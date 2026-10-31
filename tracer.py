"""
DevArena CPython Tracing Harness (tracer.py)
Target Runtime: Python 3.12 - 3.14 (Pyodide 314.0.7+)
Curriculum: CBSE Class 11 & 12 Computer Science (083) / Informatics Practices (065)

Implements:
- Single-namespace execution: exec(code_obj, user_globals)
- Live proxy protection on Python 3.13+: deep immediate serialization and diffing (id, display)
- Per-frame pending step mapping with static emission and dynamic back-filling
- In-place buffer mutation (Path A) vs JSON PATCH message emission (Path B)
- Handled exception informational steps vs collapsed unwinding vs terminal error snapshot
- Single return statement snapshot matching JS engine (no doubled return)
- AST-driven condition and explanation inference
- Input queue EOF handling
- Scoped import allowlist with builtins.__import__
- Warm worker reset (MEMFS wiping, namespace clearing)
"""

import sys
import ast
import dis
import io
import json
import math
import os
import types
import builtins
from collections import deque

MAX_SAFE_INTEGER = 9007199254740991  # 2^53 - 1 (JS Number.MAX_SAFE_INTEGER)
MAX_STEPS = 2000
CHUNK_SIZE = 50
MAX_OUTPUT_LINES = 200
MAX_BYTECODE_PER_LINE = 4
MAX_CONTAINER_ITEMS = 50
FINGERPRINT_THRESHOLD = 10000
STREAM_EARLY_STEP_LIMIT = 100
STREAM_BATCH_STEP_THRESHOLD = 20
STREAM_BATCH_TIME_THRESHOLD = 0.020

# Safe CBSE curriculum standard library allowlist
SAFE_CURRICULUM_MODULES = {
    'math', 'random', 'statistics', 'string', 'datetime', 'time',
    'collections', 'itertools', 'functools', 'csv', 'json', 'pickle',
    'os', 'copy',
    # CBSE Class 11 & 12 IP (065) Data Visualization & Science
    'matplotlib', 'numpy', 'pandas', 'scipy', 'cycler', 'kiwisolver',
    'pyparsing', 'dateutil', 'six', 'pytz', 'PIL', 'contourpy', 'fonttools',
    'mpl_toolkits', 'pylab'
}


_matplotlib_hook_installed = False
_is_installing_hook = False
_active_tracer_instance = None


def install_matplotlib_hook(tracer_instance=None):
    """Intercepts matplotlib.pyplot.show to emit base64 figures over bridge."""
    global _matplotlib_hook_installed, _is_installing_hook, _active_tracer_instance
    if tracer_instance is not None:
        _active_tracer_instance = tracer_instance

    if _matplotlib_hook_installed or _is_installing_hook:
        return

    try:
        _is_installing_hook = True
        import sys
        if 'matplotlib' in sys.modules:
            import matplotlib
            matplotlib.use('Agg')
            import matplotlib.pyplot as plt

            def devarena_show(*args, **kwargs):
                global _active_tracer_instance
                fig = plt.gcf()
                if fig and (len(getattr(fig, 'axes', [])) > 0 or getattr(fig, 'get_axes', lambda: [])()):
                    import io
                    import base64
                    import json
                    buf = io.BytesIO()
                    fig.savefig(buf, format='png', bbox_inches='tight', dpi=120, facecolor='#ffffff')
                    buf.seek(0)
                    b64 = base64.b64encode(buf.read()).decode('utf-8')
                    if _active_tracer_instance and getattr(_active_tracer_instance, 'post_message', None):
                        _active_tracer_instance.post_message(json.dumps({
                            "type": "PLOT",
                            "image": f"data:image/png;base64,{b64}",
                            "format": "png",
                            "step": getattr(_active_tracer_instance, 'step_count', 0)
                        }))
                    plt.close(fig)
                else:
                    plt.close('all')

            plt.show = devarena_show
            _matplotlib_hook_installed = True
    except Exception:
        pass
    finally:
        _is_installing_hook = False


class DevarenaStepLimit(BaseException):
    """Subclasses BaseException so 'except Exception:' cannot intercept it."""
    pass


# ==============================================================================
# 1. VALUE SERIALIZATION & MEMORY ALIASING
# ==============================================================================

def serialize_val(val, seen_memo=None, depth=0):
    MAX_CONTAINER_ITEMS = 50
    MAX_STR_LEN = 100
    MAX_DEPTH = 6

    if seen_memo is None:
        seen_memo = set()

    obj_id = id(val)
    obj_type = type(val).__name__

    # 1. Primitives, Ints & Floats
    if val is None:
        return {"type": "NoneType", "value": None, "display": "None"}
    if isinstance(val, bool):
        return {"type": "bool", "value": val, "display": "True" if val else "False"}
    if isinstance(val, int):
        if abs(val) > MAX_SAFE_INTEGER:
            return {"type": "int", "value": str(val), "display": str(val), "is_bigint": True}
        return {"type": "int", "value": val, "display": str(val)}
    if isinstance(val, float):
        display_str = repr(val)
        if math.isnan(val):
            return {"type": "float", "value": "nan", "display": "nan"}
        if math.isinf(val):
            val_str = "inf" if val > 0 else "-inf"
            return {"type": "float", "value": val_str, "display": val_str}
        return {"type": "float", "value": val, "display": display_str}
    if isinstance(val, str):
        truncated = len(val) > MAX_STR_LEN
        truncated_text = val[:MAX_STR_LEN]
        escaped_repr = repr(truncated_text)
        if truncated:
            quote = escaped_repr[0]
            display_str = f"{escaped_repr[:-1]}…{quote}"
        else:
            display_str = escaped_repr
        return {
            "type": "str",
            "value": truncated_text + ("…" if truncated else ""),
            "display": display_str,
            "truncated": truncated,
            "length": len(val)
        }

    # Depth & Cycle Protection
    if depth >= MAX_DEPTH:
        name_hint = getattr(val, 'name', None)
        disp = f"<{obj_type} name={repr(name_hint)}>" if name_hint is not None else "…"
        res = {"type": obj_type, "id": obj_id, "display": disp, "truncated": True}
        if name_hint is not None:
            res["name"] = name_hint
        return res
    if obj_id in seen_memo:
        name_hint = getattr(val, 'name', None)
        disp = f"<Circular {obj_type} name={repr(name_hint)} #{obj_id}>" if name_hint is not None else f"<Circular {obj_type} #{obj_id}>"
        res = {"type": obj_type, "id": obj_id, "display": disp}
        if name_hint is not None:
            res["name"] = name_hint
        return res

    seen_memo.add(obj_id)

    # 2. Sequential Collections (list, tuple, set, deque)
    if isinstance(val, (list, deque)):
        items = list(val)
        total_len = len(items)
        truncated = total_len > MAX_CONTAINER_ITEMS
        sliced = items[:MAX_CONTAINER_ITEMS]
        children = [serialize_val(item, seen_memo.copy(), depth + 1) for item in sliced]
        displays = [c["display"] for c in children]
        if truncated:
            displays.append("…")
        if total_len <= FINGERPRINT_THRESHOLD:
            content_hash = hash((total_len, tuple(map(id, items))))
        else:
            content_hash = hash((total_len, tuple(map(id, items[:MAX_CONTAINER_ITEMS])), tuple(map(id, items[-10:]))))
        val_type = "deque" if isinstance(val, deque) else "list"
        display_str = f"deque([{', '.join(displays)}])" if isinstance(val, deque) else f"[{', '.join(displays)}]"
        return {
            "type": val_type,
            "id": obj_id,
            "value": children,
            "display": display_str,
            "truncated": truncated,
            "length": total_len,
            "hash": content_hash
        }

    if isinstance(val, tuple):
        items = val
        total_len = len(items)
        truncated = total_len > MAX_CONTAINER_ITEMS
        sliced = items[:MAX_CONTAINER_ITEMS]
        children = [serialize_val(item, seen_memo.copy(), depth + 1) for item in sliced]
        displays = [c["display"] for c in children]
        if truncated:
            displays.append("…")
        if total_len == 1 and not truncated:
            display_str = f"({displays[0]},)"
        else:
            display_str = f"({', '.join(displays)})"
        if total_len <= FINGERPRINT_THRESHOLD:
            content_hash = hash((total_len, tuple(map(id, items))))
        else:
            content_hash = hash((total_len, tuple(map(id, items[:MAX_CONTAINER_ITEMS])), tuple(map(id, items[-10:]))))
        return {
            "type": "tuple",
            "id": obj_id,
            "value": children,
            "display": display_str,
            "truncated": truncated,
            "length": total_len,
            "hash": content_hash
        }

    if isinstance(val, set):
        items = list(val)
        total_len = len(items)
        truncated = total_len > MAX_CONTAINER_ITEMS
        sliced = items[:MAX_CONTAINER_ITEMS]
        children = [serialize_val(item, seen_memo.copy(), depth + 1) for item in sliced]
        displays = [c["display"] for c in children]
        if truncated:
            displays.append("…")
        display_str = "set()" if total_len == 0 else f"{{{', '.join(displays)}}}"
        if total_len <= FINGERPRINT_THRESHOLD:
            content_hash = hash((total_len, frozenset(map(id, items))))
        else:
            content_hash = hash((total_len, tuple(map(id, sliced))))
        return {
            "type": "set",
            "id": obj_id,
            "value": children,
            "display": display_str,
            "truncated": truncated,
            "length": total_len,
            "hash": content_hash
        }

    # 3. Mappings (dict) with Non-String Keys via Value Model
    if isinstance(val, dict):
        total_len = len(val)
        truncated = total_len > MAX_CONTAINER_ITEMS
        pairs = list(val.items())[:MAX_CONTAINER_ITEMS]
        entries = []
        child_dict_compat = {}
        pair_displays = []
        for k, v in pairs:
            k_serialized = serialize_val(k, seen_memo.copy(), depth + 1)
            v_serialized = serialize_val(v, seen_memo.copy(), depth + 1)
            entries.append({"key": k_serialized, "value": v_serialized})
            child_dict_compat[str(k)] = v_serialized
            pair_displays.append(f"{k_serialized['display']}: {v_serialized['display']}")
        if truncated:
            pair_displays.append("…")
        if total_len <= FINGERPRINT_THRESHOLD:
            content_hash = hash((total_len, tuple((k, id(v)) for k, v in val.items())))
        else:
            content_hash = hash((total_len, tuple((id(k), id(v)) for k, v in pairs)))
        return {
            "type": "dict",
            "id": obj_id,
            "value": child_dict_compat,
            "entries": entries,
            "display": f"{{{', '.join(pair_displays)}}}",
            "truncated": truncated,
            "length": total_len,
            "hash": content_hash
        }

    # 4. Classes vs Instances vs Functions
    if isinstance(val, type):
        return {"type": "class", "id": obj_id, "value": val.__name__, "display": f"<class '{val.__name__}'>"}

    if callable(val):
        name = getattr(val, '__name__', str(val))
        return {"type": "function", "id": obj_id, "value": f"<function {name}>", "display": f"<function {name}>"}

    # 4.5. Data Science / Curriculum Structures (DataFrame, Series, ndarray)
    if obj_type == "DataFrame" and hasattr(val, "shape") and hasattr(val, "columns"):
        try:
            rows, cols = val.shape
            col_names = [str(c) for c in val.columns]
            cols_summary = ", ".join(col_names[:5]) + ("…" if len(col_names) > 5 else "")
            disp = f"DataFrame ({rows}×{cols})\nCols: [{cols_summary}]"
            return {
                "type": "DataFrame",
                "id": obj_id,
                "display": disp,
                "shape": [int(rows), int(cols)],
                "columns": col_names,
                "length": int(rows)
            }
        except Exception:
            pass

    if obj_type == "Series" and hasattr(val, "shape"):
        try:
            length = int(val.shape[0]) if len(val.shape) > 0 else len(val)
            disp = f"Series ({length} items)"
            return {
                "type": "Series",
                "id": obj_id,
                "display": disp,
                "shape": [int(s) for s in val.shape],
                "length": length
            }
        except Exception:
            pass

    if obj_type == "ndarray" and hasattr(val, "shape"):
        try:
            shape_str = "×".join(map(str, val.shape))
            dtype_str = str(getattr(val, "dtype", "num"))
            disp = f"ndarray ({shape_str}) [{dtype_str}]"
            return {
                "type": "ndarray",
                "id": obj_id,
                "display": disp,
                "shape": [int(s) for s in val.shape]
            }
        except Exception:
            pass

    if hasattr(val, '__dict__'):
        cls_name = val.__class__.__name__
        name_hint = getattr(val, 'name', None)
        attrs = {
            k: serialize_val(v, seen_memo.copy(), depth + 1)
            for k, v in list(val.__dict__.items())[:MAX_CONTAINER_ITEMS]
            if not k.startswith('_devarena_') and not (k.startswith('__') and k.endswith('__'))
        }
        disp = f"<{cls_name} name={repr(name_hint)}>" if name_hint is not None else f"<{cls_name} instance #{obj_id}>"
        res = {
            "type": cls_name,
            "id": obj_id,
            "value": attrs,
            "display": disp
        }
        if name_hint is not None:
            res["name"] = name_hint
        return res

    return {"type": obj_type, "id": obj_id, "display": repr(val)[:MAX_STR_LEN]}


def serialize_scope(mapping):
    """
    Serializes a scope dictionary/proxy into Record<string, ValueObject>.
    Filters out dunders (__*__) and _devarena_* harness internal variables.
    Preserves single-underscore names like `_` or `_temp`.
    """
    out = {}
    for k, v in mapping.items():
        if not isinstance(k, str):
            continue
        # Scope Filter: Hide dunders and _devarena_* prefix only
        if (k.startswith('__') and k.endswith('__')) or k.startswith('_devarena_'):
            continue
        # Filter module objects
        if isinstance(v, types.ModuleType):
            continue
        out[k] = serialize_val(v)
    return out


def diff_scope(old_scope, new_scope):
    """
    Diffs two serialized scopes to detect variable changes.
    Detects in-place container mutations where id is unchanged but display/value/length/hash changed.
    """
    changed = []
    for k, new_v in new_scope.items():
        if k not in old_scope:
            changed.append(k)
        else:
            old_v = old_scope[k]
            # Changed if id changed OR display changed OR length changed OR content hash changed
            if (old_v.get('id') != new_v.get('id') or
                old_v.get('display') != new_v.get('display') or
                old_v.get('length') != new_v.get('length') or
                old_v.get('hash') != new_v.get('hash')):
                changed.append(k)
    return changed


# ==============================================================================
# 2. BYTECODE DISASSEMBLY & MAPPING
# ==============================================================================

BYTECODE_DESC_MAP = {
    'LOAD_CONST': 'Push constant onto stack',
    'LOAD_FAST': 'Push local variable onto stack',
    'LOAD_FAST_BORROW': 'Push local variable onto stack',
    'LOAD_FAST_BORROW_LOAD_FAST_BORROW': 'Push dual locals onto stack',
    'LOAD_SMALL_INT': 'Push small integer onto stack',
    'LOAD_GLOBAL': 'Push global symbol onto stack',
    'LOAD_NAME': 'Push identifier onto stack',
    'STORE_FAST': 'Store top of stack into local slot',
    'STORE_NAME': 'Store top of stack into global slot',
    'STORE_GLOBAL': 'Store top of stack into global slot',
    'STORE_SUBSCR': 'Store into list/dict slot',
    'BINARY_OP': 'Execute arithmetic operation',
    'BINARY_SLICE': 'Extract sequence slice [start:stop]',
    'COMPARE_OP': 'Execute comparison test',
    'CONTAINS_OP': 'Execute membership test',
    'POP_JUMP_IF_FALSE': 'Jump if condition is False',
    'POP_JUMP_IF_TRUE': 'Jump if condition is True',
    'FOR_ITER': 'Iterate next item or exit loop',
    'GET_ITER': 'Obtain sequence iterator',
    'END_FOR': 'Loop sequence exhausted',
    'POP_ITER': 'Clean up exhausted iterator',
    'CALL': 'Invoke function activation',
    'CALL_KW': 'Invoke function with keywords',
    'MAKE_FUNCTION': 'Bind function blueprint in symbol table',
    'RETURN_VALUE': 'Pop frame and return value',
    'BUILD_LIST': 'Construct list on heap',
    'BUILD_MAP': 'Construct dict on heap',
    'BUILD_STRING': 'Format and join f-string',
    'FORMAT_SIMPLE': 'Format into string representation',
    'LIST_EXTEND': 'Extend list container',
    'LOAD_ATTR': 'Access object attribute or method',
    'JUMP_FORWARD': 'Forward jump over block',
    'JUMP_BACKWARD': 'Backward jump to loop test',
    'PUSH_NULL': 'Push NULL placeholder for call protocol',
    'POP_TOP': 'Discard top of evaluation stack',
    'TO_BOOL': 'Coerce evaluation operand to bool',
    'RESUME': 'Execution resumed in frame',
    'NOP': 'No operation placeholder',
    'NOT_TAKEN': 'Conditional jump not taken'
}


_BYTECODE_CACHE = {}


def disassemble_line(code_obj, line_no):
    """
    Extracts bytecode instructions for a specific line number.
    Caches parsed instructions per code object to maintain O(1) step emission speed.
    Suppresses internal CACHE instructions.
    """
    cid = id(code_obj)
    if cid not in _BYTECODE_CACHE:
        by_line = {}
        try:
            for inst in dis.get_instructions(code_obj):
                ln = inst.starts_line or (inst.positions.lineno if inst.positions else None)
                if ln and inst.opname != 'CACHE':
                    arg_str = str(inst.argval) if inst.argval is not None else ''
                    desc = BYTECODE_DESC_MAP.get(inst.opname, f"Python virtual machine opcode {inst.opname}")
                    by_line.setdefault(ln, []).append({
                        "offset": inst.offset,
                        "op": inst.opname,
                        "arg": arg_str,
                        "desc": desc
                    })
        except Exception:
            pass
        _BYTECODE_CACHE[cid] = by_line

    cached = _BYTECODE_CACHE[cid].get(line_no)
    if cached:
        return cached[:MAX_BYTECODE_PER_LINE]
    return [{"offset": 0, "op": "NOP", "arg": "", "desc": "Statement execution step"}]


# ==============================================================================
# 3. AST EXPLANATION & CONDITION SYNTHESIZER
# ==============================================================================

class AstAnalyzer:
    """Pre-indexes AST nodes to infer branch conditions and generate educational stories."""

    def __init__(self, source_code):
        self.source_lines = source_code.splitlines()
        self.stmt_by_line = {}
        self.node_by_line = {}
        self.if_nodes = {}
        self.while_nodes = {}
        self.return_lines = set()
        self.multiline_continuation_lines = set()
        self.multiline_statements = set()
        self.bare_call_lines = set()
        self.assign_call_lines = set()
        self.else_map = {}

        try:
            tree = ast.parse(source_code)
            user_funcs = {node.name for node in ast.walk(tree) if isinstance(node, ast.FunctionDef)}
            for node in ast.walk(tree):
                if hasattr(node, 'lineno'):
                    self.node_by_line[node.lineno] = node
                if isinstance(node, ast.stmt):
                    self.stmt_by_line[node.lineno] = node

                if isinstance(node, (ast.Assign, ast.AugAssign, ast.Expr, ast.Assert)):
                    s = node.lineno
                    e = getattr(node, 'end_lineno', s) or s
                    if e > s:
                        self.multiline_statements.add(s)
                        for l in range(s + 1, e + 1):
                            self.multiline_continuation_lines.add(l)
                    if isinstance(node, (ast.Assign, ast.AugAssign)):
                        val_node = getattr(node, 'value', None)
                        if val_node and any(isinstance(desc, ast.Call) for desc in ast.walk(val_node)):
                            self.assign_call_lines.add(node.lineno)

                elif isinstance(node, ast.If):
                    self.if_nodes[node.lineno] = node
                    test_s = getattr(node.test, 'lineno', node.lineno)
                    test_e = getattr(node.test, 'end_lineno', test_s) or test_s
                    if test_s > node.lineno:
                        self.stmt_by_line[test_s] = node
                        self.if_nodes[test_s] = node
                    if test_e > test_s:
                        for l in range(test_s + 1, test_e + 1):
                            self.multiline_continuation_lines.add(l)
                    if node.orelse and not isinstance(node.orelse[0], ast.If):
                        first_orelse = node.orelse[0].lineno
                        body_end = getattr(node.body[-1], 'end_lineno', node.body[-1].lineno) or node.body[-1].lineno
                        el = first_orelse - 1
                        for l in range(body_end + 1, first_orelse):
                            if 'else:' in self.get_line_code(l):
                                el = l
                                break
                        orelse_end = getattr(node.orelse[-1], 'end_lineno', node.orelse[-1].lineno) or node.orelse[-1].lineno
                        self.else_map[node.lineno] = (el, first_orelse, orelse_end)
                        if test_s > node.lineno:
                            self.else_map[test_s] = (el, first_orelse, orelse_end)

                elif isinstance(node, ast.While):
                    self.while_nodes[node.lineno] = node
                    test_s = getattr(node.test, 'lineno', node.lineno)
                    test_e = getattr(node.test, 'end_lineno', test_s) or test_s
                    if test_s > node.lineno:
                        self.stmt_by_line[test_s] = node
                        self.while_nodes[test_s] = node
                    if test_e > test_s:
                        for l in range(test_s + 1, test_e + 1):
                            self.multiline_continuation_lines.add(l)
                elif isinstance(node, ast.Return):
                    val_node = getattr(node, 'value', None)
                    calls = [desc for desc in ast.walk(val_node) if isinstance(desc, ast.Call)] if val_node else []
                    has_call = any(getattr(c.func, 'id', '') in user_funcs or isinstance(c.func, ast.Attribute) for c in calls)
                    if not has_call:
                        self.return_lines.add(node.lineno)
                    s = node.lineno
                    e = getattr(node, 'end_lineno', s) or s
                    if e > s:
                        for l in range(s + 1, e + 1):
                            self.multiline_continuation_lines.add(l)

            for node in ast.walk(tree):
                if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
                    func_id = getattr(node.value.func, 'id', None)
                    if func_id in user_funcs:
                        self.bare_call_lines.add(node.lineno)
        except Exception:
            pass

    def get_line_code(self, line_no):
        if 1 <= line_no <= len(self.source_lines):
            return self.source_lines[line_no - 1]
        return ""

    def infer_condition(self, line_no, next_line_no):
        """
        Infers whether a condition evaluated to True or False by comparing
        the line number of the next statement executed in this frame.
        """
        if line_no in self.if_nodes:
            node = self.if_nodes[line_no]
            try:
                expr_str = ast.unparse(node.test)
            except Exception:
                expr_str = "condition"

            if not node.body:
                return {"expr": expr_str, "result": True}

            body_start = node.body[0].lineno
            body_end = max(getattr(child, 'end_lineno', child.lineno) or child.lineno for child in node.body)

            if next_line_no is None:
                result = False
            else:
                # If next_line falls within the if-body range, branch was taken (True)
                result = (body_start <= next_line_no <= body_end)
            return {"expr": expr_str, "result": result}

        if line_no in self.while_nodes:
            node = self.while_nodes[line_no]
            try:
                expr_str = ast.unparse(node.test)
            except Exception:
                expr_str = "condition"

            if not node.body:
                return {"expr": expr_str, "result": True}

            body_start = node.body[0].lineno
            body_end = max(getattr(child, 'end_lineno', child.lineno) or child.lineno for child in node.body)
            if next_line_no is None:
                result = False
            else:
                result = (body_start <= next_line_no <= body_end)
            return {"expr": expr_str, "result": result}

        return None

    def synthesize(self, line_no, snap_vars, changed_vars, condition_info=None, stdout_added=""):
        node = self.stmt_by_line.get(line_no) or self.node_by_line.get(line_no)
        raw_code = self.get_line_code(line_no).strip()

        # Print statement
        if stdout_added:
            clean_out = stdout_added.strip()
            lines = [l for l in clean_out.split('\n') if l]
            if len(lines) > 1:
                story_msg = f"The program printed a {len(lines)}-line tabular block to the console output below."
                exp_msg = f"Standard output write: sent {len(lines)} formatted lines to stdout buffer."
            else:
                story_msg = f"The program printed: {clean_out}" if clean_out else "The program printed a blank newline."
                exp_msg = f"Standard output write: sent '{clean_out}' to stdout buffer."
            return {
                "story": story_msg,
                "explanation": exp_msg
            }

        if isinstance(node, ast.Assign):
            try:
                target = ast.unparse(node.targets[0])
            except Exception:
                target = changed_vars[0] if changed_vars else 'target'
            val_disp = snap_vars.get(target, {}).get('display', 'value')
            return {
                "story": f"Variable '{target}' was set to {val_disp}.",
                "explanation": f"Assignment statement: bound identifier '{target}' to {val_disp} in symbol table."
            }

        if isinstance(node, ast.AugAssign):
            try:
                target = ast.unparse(node.target)
            except Exception:
                target = changed_vars[0] if changed_vars else 'target'
            val_disp = snap_vars.get(target, {}).get('display', 'value')
            return {
                "story": f"Updated '{target}': value is now {val_disp}.",
                "explanation": f"In-place augmented assignment evaluated on variable '{target}'."
            }

        if condition_info:
            expr_str = condition_info.get("expr", "condition")
            res_bool = condition_info.get("result", True)
            res_str = "True" if res_bool else "False"
            action = "entering block" if res_bool else "skipping branch"
            return {
                "story": f"Condition ({expr_str}) evaluated to {res_str}, so {action}.",
                "explanation": f"Branch decision: test ({expr_str}) -> {res_str}."
            }

        if isinstance(node, ast.For):
            try:
                target = ast.unparse(node.target)
            except Exception:
                target = changed_vars[0] if changed_vars else 'item'
            val_disp = snap_vars.get(target, {}).get('display', 'item')
            return {
                "story": f"Loop step: variable '{target}' is now {val_disp}.",
                "explanation": f"For loop sequence advance: variable '{target}' assigned next sequence value."
            }

        if isinstance(node, ast.Return):
            try:
                ret_str = ast.unparse(node.value) if node.value else "None"
            except Exception:
                ret_str = "value"
            return {
                "story": f"Returning {ret_str} to caller.",
                "explanation": f"Return statement: popping activation record and returning {ret_str}."
            }

        # Fallback
        return {
            "story": f"Executed line: {raw_code}" if raw_code else "Executed statement step.",
            "explanation": f"Statement evaluation: {node.__class__.__name__ if node else 'line step'}."
        }


# ==============================================================================
# 4. TRACER CORE HARNESS
# ==============================================================================

class DevarenaTracer:
    """
    Tracing harness implementing the DevArena Engine-Agnostic Snapshot Contract.
    """

    def __init__(self, post_message_fn=None, stream_flush_on_line=True):
        self.post_message = post_message_fn or (lambda s: None)
        self.stream_flush_on_line = stream_flush_on_line
        self.code_str = ""
        self.code_obj = None
        self.analyzer = None
        self.user_globals = {}
        self.stdin_queue = []
        self.stdout_io = None
        self.stderr_io = None
        self.prev_stdout_pos = 0

        self.step_count = 0
        self.snapshots = []
        self.chunk_buffer = []
        self.posted_chunk_count = 0  # number of snapshots already posted to main thread
        self.frame_pending = {}      # frame_id -> snapshot_index
        self.frame_prev_vars = {}    # frame_id -> frozen serialized vars dict
        self.module_frame_id = None
        self.active_exception_id = None
        self.last_exception_snap_idx = None
        self.is_terminated = False
        self.last_flush_time = 0.0

    def reset(self, code_str="", stdin_queue=None):
        """Warm worker per-run reset."""
        self.code_str = code_str
        self.stdin_queue = list(stdin_queue or [])
        self.step_count = 0
        self.snapshots.clear()
        self.chunk_buffer.clear()
        self.posted_chunk_count = 0
        self.frame_pending.clear()
        self.frame_prev_vars.clear()
        self.module_frame_id = None
        self.active_exception_id = None
        self.last_exception_snap_idx = None
        self.is_terminated = False
        import time
        self.last_flush_time = time.perf_counter()

        self.stdout_io = io.StringIO()
        self.stderr_io = io.StringIO()
        self.prev_stdout_pos = 0
        self.analyzer = AstAnalyzer(code_str)
        self.user_globals = {}

    def get_stdout_lines(self):
        val = self.stdout_io.getvalue()
        if not val:
            return []
        lines = val.splitlines()
        return lines[:MAX_OUTPUT_LINES]

    def get_new_stdout(self):
        self.stdout_io.seek(self.prev_stdout_pos)
        added = self.stdout_io.read()
        self.prev_stdout_pos = self.stdout_io.tell()
        return added

    def should_trace_frame(self, frame):
        """Frame policy: only trace user code (<devarena>) and suppress <genexpr>/<lambda>."""
        if frame.f_code.co_filename != '<devarena>':
            return False
        co_name = frame.f_code.co_name
        # Suppress internal code objects like <genexpr>, <listcomp>, <dictcomp>, <lambda>
        if co_name.startswith('<') and co_name != '<module>':
            return False
        return True

    def get_call_stack_models(self, frame):
        """Builds callStack array of active function activation records."""
        stack = []
        curr = frame
        while curr is not None:
            if curr.f_code.co_filename == '<devarena>' and curr.f_code.co_name != '<module>':
                if not curr.f_code.co_name.startswith('<'):
                    # Function frame
                    args_dict = {}
                    arg_names = curr.f_code.co_varnames[:curr.f_code.co_argcount]
                    for name in arg_names:
                        if name in curr.f_locals:
                            args_dict[name] = serialize_val(curr.f_locals[name])
                    stack.append({
                        "name": curr.f_code.co_name,
                        "args": args_dict,
                        "returnLine": curr.f_back.f_lineno if curr.f_back else 1,
                        "locals": serialize_scope(curr.f_locals)
                    })
            curr = curr.f_back
        stack.reverse()
        return stack

    def emit_static_snapshot(self, frame, line_no, event_kind):
        """Emits static snapshot immediately upon line/call event."""
        if self.step_count >= MAX_STEPS:
            raise DevarenaStepLimit(f"Execution step limit exceeded ({MAX_STEPS} steps).")

        self.step_count += 1
        stmt_node = self.analyzer.stmt_by_line.get(line_no)
        display_line = getattr(stmt_node, 'lineno', line_no) if stmt_node else line_no
        raw_stmt = self.analyzer.get_line_code(display_line).strip()
        call_stack = self.get_call_stack_models(frame)
        depth = len(call_stack)  # depth == callStack.length (0 at module level)
        bytecode = disassemble_line(frame.f_code, line_no)

        snap = {
            "step": self.step_count,
            "line": display_line,
            "stmt": raw_stmt,
            "event": event_kind,
            "vars": {},
            "globals": {},
            "callStack": call_stack,
            "depth": depth,
            "changed": [],
            "output": self.get_stdout_lines(),
            "condition": None,
            "iteration": None,
            "story": "",
            "explanation": "",
            "bytecode": bytecode,
            "evalStack": []
        }

        snap_idx = len(self.snapshots)
        self.snapshots.append(snap)
        self.chunk_buffer.append(snap)
        if self.stream_flush_on_line:
            if self.step_count <= STREAM_EARLY_STEP_LIMIT:
                self.check_flush_chunk(force=True)
            else:
                self.check_flush_chunk()
        else:
            self.check_flush_chunk()
        return snap_idx

    def backfill_step(self, snap_idx, frame=None, next_line_no=None, return_val_obj=None, explicit_vars=None, fid=None):
        """
        Back-fills dynamic fields into snapshot at snap_idx.
        Path A: If snapshot is still in chunk_buffer, mutate in-place.
        Path B: If snapshot was already posted in a CHUNK, post a PATCH message.
        """
        if snap_idx < 0 or snap_idx >= len(self.snapshots):
            return

        snap = self.snapshots[snap_idx]
        is_module = (frame.f_code.co_name == '<module>') if frame is not None else (not snap.get("callStack"))
        serialized_globals = serialize_scope(self.user_globals)

        if explicit_vars is not None:
            final_vars = explicit_vars
        elif frame is not None:
            serialized_locals = serialize_scope(frame.f_locals)
            final_vars = serialized_locals if not is_module else serialized_globals
        else:
            final_vars = serialized_globals if is_module else (snap.get("vars") or serialized_globals)

        # Task 8: Omit duplicate globals dict at module level where vars === globals
        payload_globals = {} if is_module else serialized_globals

        if fid is None:
            fid = id(frame) if frame is not None else (self.module_frame_id if is_module else snap_idx)
        prev_vars = self.frame_prev_vars.get(fid, {})
        changed_vars = diff_scope(prev_vars, final_vars)
        self.frame_prev_vars[fid] = final_vars.copy()

        # Compute output & narratives
        stdout_added = self.get_new_stdout()
        all_output = self.get_stdout_lines() if stdout_added else snap.get("output", self.get_stdout_lines())
        condition_info = self.analyzer.infer_condition(snap["line"], next_line_no)
        narratives = self.analyzer.synthesize(
            snap["line"],
            final_vars,
            changed_vars,
            condition_info,
            stdout_added
        )

        if snap.get("event") == "exception" and snap.get("story"):
            story_text = snap["story"]
            explanation_text = snap["explanation"]
        else:
            story_text = narratives["story"]
            explanation_text = narratives["explanation"]

        patch_data = {
            "vars": final_vars,
            "globals": payload_globals,
            "changed": changed_vars,
            "output": all_output,
            "condition": condition_info,
            "story": story_text,
            "explanation": explanation_text
        }
        if return_val_obj is not None:
            patch_data["return_value"] = return_val_obj

        # Update in memory
        for k, v in patch_data.items():
            if v is not None or k == "condition":
                snap[k] = v

        # Determine Path A vs Path B
        if snap_idx >= self.posted_chunk_count:
            # Path A: still in unposted chunk_buffer, in-place mutation complete!
            pass
        else:
            # Path B: already posted in an earlier chunk; send PATCH
            msg = {
                "type": "PATCH",
                "idx": snap_idx,
                "vars": final_vars,
                "globals": payload_globals,
                "changed": changed_vars,
                "output": all_output,
                "condition": condition_info,
                "story": narratives["story"],
                "explanation": narratives["explanation"],
                "return_value": return_val_obj
            }
            self.post_message(json.dumps(msg))

    def check_flush_chunk(self, force=False):
        """Flushes chunk_buffer if batch threshold or time interval reached, or if forced."""
        if not self.chunk_buffer:
            return
        import time
        now = time.perf_counter()
        threshold = 1 if (self.stream_flush_on_line and self.step_count <= STREAM_EARLY_STEP_LIMIT) else (STREAM_BATCH_STEP_THRESHOLD if self.stream_flush_on_line else CHUNK_SIZE)
        time_threshold = STREAM_BATCH_TIME_THRESHOLD
        if force or len(self.chunk_buffer) >= threshold or (now - self.last_flush_time) >= time_threshold:
            msg = {
                "type": "CHUNK",
                "snapshots": self.chunk_buffer
            }
            self.post_message(json.dumps(msg))
            self.posted_chunk_count += len(self.chunk_buffer)
            self.chunk_buffer = []
            self.last_flush_time = now

    def flush_remaining_chunks(self):
        """Flushes any remaining snapshots in chunk_buffer before DONE."""
        if self.chunk_buffer:
            msg = {
                "type": "CHUNK",
                "snapshots": self.chunk_buffer
            }
            self.post_message(json.dumps(msg))
            self.posted_chunk_count += len(self.chunk_buffer)
            self.chunk_buffer = []

    def backfill_all_pending(self, frame=None):
        """Back-fills all active pending frames on termination (SUCCESS, STEP_LIMIT, ERROR)."""
        # First walk active frames if frame is provided
        curr = frame
        while curr is not None:
            fid = id(curr)
            if fid in self.frame_pending:
                pending_idx = self.frame_pending.pop(fid)
                self.backfill_step(pending_idx, curr)
            curr = curr.f_back

        # Back-fill any remaining pending snapshots (e.g. module level that completed)
        for fid, pending_idx in list(self.frame_pending.items()):
            self.frame_pending.pop(fid, None)
            self.backfill_step(pending_idx, fid=fid)

    def trace_dispatch(self, frame, event, arg):
        if not self.should_trace_frame(frame):
            return None

        fid = id(frame)
        if frame.f_code.co_name == '<module>':
            self.module_frame_id = fid
        line_no = frame.f_lineno

        # 1. LINE EVENT
        if event == 'line':
            self.active_exception_id = None
            # Skip multiline container continuation lines
            if line_no in self.analyzer.multiline_continuation_lines:
                return self.trace_dispatch

            # Skip re-entrant line events for multi-line statements (e.g. CPython CALL opcode re-visiting call line)
            if fid in self.frame_pending:
                prev_idx = self.frame_pending[fid]
                prev_snap = self.snapshots[prev_idx]
                stmt_node = self.analyzer.stmt_by_line.get(line_no)
                canon_line = getattr(stmt_node, 'lineno', line_no) if stmt_node else line_no
                if canon_line in self.analyzer.multiline_statements:
                    if prev_snap['line'] == canon_line and prev_snap.get('stmt') == self.analyzer.get_line_code(canon_line).strip():
                        return self.trace_dispatch

            # Skip duplicate return statement line step to match JS engine
            if line_no in self.analyzer.return_lines:
                if fid in self.frame_pending:
                    pending_idx = self.frame_pending.pop(fid)
                    self.backfill_step(pending_idx, frame, next_line_no=line_no)
                return self.trace_dispatch

            # Synthetic else step handling (matching JS engine parity)
            if fid in self.frame_pending:
                prev_idx = self.frame_pending[fid]
                prev_snap = self.snapshots[prev_idx]
                if prev_snap['line'] in self.analyzer.else_map:
                    else_info = self.analyzer.else_map[prev_snap['line']]
                    else_line, orelse_start, orelse_end = else_info
                    if orelse_start <= line_no <= orelse_end:
                        pending_idx = self.frame_pending.pop(fid)
                        self.backfill_step(pending_idx, frame, next_line_no=else_line)
                        else_idx = self.emit_static_snapshot(frame, else_line, 'branch')
                        self.snapshots[else_idx]['stmt'] = 'else:'
                        self.snapshots[else_idx]['story'] = 'None of the conditions were True, so execution falls into the else block.'
                        self.snapshots[else_idx]['explanation'] = 'Default else branch selected.'
                        self.backfill_step(else_idx, frame, next_line_no=line_no)

            # Back-fill previous pending step for this frame
            if fid in self.frame_pending:
                pending_idx = self.frame_pending.pop(fid)
                self.backfill_step(pending_idx, frame, next_line_no=line_no)

            # Determine event classification from statement AST node
            event_kind = 'step'
            stmt_node = self.analyzer.stmt_by_line.get(line_no)
            if isinstance(stmt_node, (ast.Assign, ast.AugAssign, ast.FunctionDef)):
                event_kind = 'assign'
            elif isinstance(stmt_node, (ast.If, ast.While, ast.Break, ast.Continue)):
                event_kind = 'branch'
            elif isinstance(stmt_node, ast.For):
                event_kind = 'loopIter'
            elif isinstance(stmt_node, ast.Expr) and isinstance(stmt_node.value, ast.Call):
                if isinstance(stmt_node.value.func, ast.Attribute):
                    event_kind = 'assign'
                else:
                    func_name = getattr(stmt_node.value.func, 'id', '')
                    if func_name == 'print':
                        event_kind = 'print'
            elif isinstance(stmt_node, ast.Return):
                event_kind = 'return'

            # Emit static snapshot and record pending
            snap_idx = self.emit_static_snapshot(frame, line_no, event_kind)
            self.frame_pending[fid] = snap_idx
            return self.trace_dispatch

        # 2. CALL EVENT
        elif event == 'call':
            if frame.f_code.co_name == '<module>':
                return self.trace_dispatch

            caller_frame = frame.f_back
            caller_line = caller_frame.f_lineno if caller_frame else line_no
            caller_fid = id(caller_frame) if caller_frame else None

            # Retag call-site pending line step as 'call' if caller is pending at this line
            if caller_fid and caller_fid in self.frame_pending:
                pending_idx = self.frame_pending[caller_fid]
                snap = self.snapshots[pending_idx]
                snap['line'] = caller_line
                snap['event'] = 'call'
                snap['stmt'] = self.analyzer.get_line_code(caller_line).strip()
                snap['callStack'] = self.get_call_stack_models(frame)
                snap['depth'] = len(snap['callStack'])
                self.backfill_step(pending_idx, frame)
                return self.trace_dispatch

            # Dedicated call snapshot with caller's line
            snap_idx = self.emit_static_snapshot(caller_frame or frame, caller_line, 'call')
            snap = self.snapshots[snap_idx]
            snap['callStack'] = self.get_call_stack_models(frame)
            snap['depth'] = len(snap['callStack'])
            self.backfill_step(snap_idx, frame)
            return self.trace_dispatch

        # 3. RETURN EVENT
        elif event == 'return':
            if self.active_exception_id is not None:
                # Frame popped due to unwinding exception, do not emit return snapshot
                return self.trace_dispatch

            if frame.f_code.co_name == '<module>':
                return self.trace_dispatch

            caller_frame = frame.f_back
            caller_line = caller_frame.f_lineno if caller_frame else line_no

            # Back-fill any pending line in this frame before returning
            ret_val_obj = serialize_val(arg)
            if fid in self.frame_pending:
                pending_idx = self.frame_pending.pop(fid)
                self.backfill_step(pending_idx, frame, next_line_no=frame.f_lineno, return_val_obj=ret_val_obj)

            # Emit single return snapshot matching JS engine at caller line
            snap_idx = self.emit_static_snapshot(caller_frame or frame, caller_line, 'return')
            self.snapshots[snap_idx]["return_value"] = ret_val_obj
            self.backfill_step(snap_idx, caller_frame or frame, return_val_obj=ret_val_obj)

            # If caller line was an assignment with a function call (e.g. bill = compute_bill(...)),
            # emit the completed assign step at caller line
            if caller_line in self.analyzer.assign_call_lines and caller_frame is not None:
                assign_idx = self.emit_static_snapshot(caller_frame, caller_line, 'assign')
                self.frame_pending[id(caller_frame)] = assign_idx
            return self.trace_dispatch

        # 4. EXCEPTION EVENT
        elif event == 'exception':
            exc_type, exc_val, exc_tb = arg
            exc_id = id(exc_val)

            # Collapse unwinding events: only report initial raise point
            if self.active_exception_id == exc_id:
                return self.trace_dispatch
            self.active_exception_id = exc_id

            # Emit informational exception step
            snap_idx = self.emit_static_snapshot(frame, line_no, 'exception')
            self.last_exception_snap_idx = snap_idx
            self.snapshots[snap_idx]["story"] = f"⚠️ Exception {exc_type.__name__} raised on line {line_no}."
            self.snapshots[snap_idx]["explanation"] = f"Exception signal: {exc_type.__name__}: {exc_val}"
            self.backfill_step(snap_idx, frame)
            return self.trace_dispatch

        return self.trace_dispatch

    def run(self, code_str, stdin_queue=None):
        """
        Main execution entry point.
        Executes code_str in user_globals with guarded imports and input override.
        """
        self.reset(code_str, stdin_queue)

        # 1. Pre-Compile Syntax Check
        try:
            self.code_obj = compile(code_str, '<devarena>', 'exec')
        except SyntaxError as e:
            err_line = e.lineno or 1
            err_snap = {
                "step": 1,
                "line": err_line,
                "stmt": (e.text or '').strip(),
                "event": "error",
                "vars": {}, "globals": {}, "callStack": [], "depth": 0,
                "changed": [], "output": [], "condition": None, "iteration": None,
                "story": f"⚠️ Syntax Error on line {err_line}: {e.msg}",
                "explanation": f"Python Syntax Grammar Violation: {e.msg}",
                "bytecode": [], "evalStack": [],
                "error": {"type": type(e).__name__, "message": e.msg, "line": err_line}
            }
            self.snapshots.append(err_snap)
            self.post_message(json.dumps({"type": "CHUNK", "snapshots": [err_snap]}))
            self.post_message(json.dumps({"type": "DONE", "status": "SYNTAX_ERROR", "error": str(e)}))
            return self.snapshots

        # 2. Setup Stdin and Input Override
        orig_input = builtins.input

        def custom_input(prompt=""):
            if prompt:
                self.stdout_io.write(str(prompt))
            if not self.stdin_queue:
                item = "0"
            else:
                item = str(self.stdin_queue.pop(0))
            self.stdout_io.write(item + "\n")
            return item

        # 3. Setup Guarded Import
        orig_import = builtins.__import__

        def guarded_import(name, globals_map=None, locals_map=None, fromlist=(), level=0):
            caller = sys._getframe(1)
            if caller.f_code.co_filename == '<devarena>':
                base_mod = name.split('.')[0]
                if base_mod not in SAFE_CURRICULUM_MODULES:
                    raise ImportError(
                        f"Module '{name}' is restricted in DevArena Studio. "
                        f"Allowed curriculum modules: {', '.join(sorted(SAFE_CURRICULUM_MODULES))}"
                    )
            mod = orig_import(name, globals_map, locals_map, fromlist, level)
            if 'matplotlib' in name:
                install_matplotlib_hook(self)
            return mod

        # 4. Prepare Single Namespace Execution
        self.user_globals = {
            "__name__": "__main__",
            "__builtins__": builtins
        }

        # Redirect standard output and override builtins
        old_stdout = sys.stdout
        old_stderr = sys.stderr
        sys.stdout = self.stdout_io
        sys.stderr = self.stderr_io
        builtins.input = custom_input
        builtins.__import__ = guarded_import

        install_matplotlib_hook(self)

        final_frame = None
        try:
            sys.settrace(self.trace_dispatch)
            # Execute with a SINGLE namespace dict
            exec(self.code_obj, self.user_globals)
        except DevarenaStepLimit as e:
            # Handled separately from student Exception
            sys.settrace(None)
            final_frame = sys._getframe()
            self.backfill_all_pending(final_frame)
            self.flush_remaining_chunks()
            self.post_message(json.dumps({
                "type": "DONE",
                "status": "STEP_LIMIT",
                "message": str(e),
                "total_steps": self.step_count
            }))
            return self.snapshots
        except Exception as e:
            # Student unhandled runtime exception
            sys.settrace(None)
            exc_tb = sys.exc_info()[2]
            err_line = 1
            while exc_tb is not None:
                if exc_tb.tb_frame.f_code.co_filename == '<devarena>':
                    err_line = exc_tb.tb_lineno
                    final_frame = exc_tb.tb_frame
                exc_tb = exc_tb.tb_next

            if final_frame:
                self.backfill_all_pending(final_frame)

            # Task 5: Merge unhandled exception step into single terminal error snapshot
            if self.last_exception_snap_idx is not None and self.last_exception_snap_idx < len(self.snapshots):
                err_snap = self.snapshots[self.last_exception_snap_idx]
                err_snap["event"] = "error"
                err_snap["story"] = f"⚠️ Runtime Error: {type(e).__name__}: {str(e)}"
                err_snap["explanation"] = f"Execution halted: {type(e).__name__}: {str(e)}"
                err_snap["error"] = {"type": type(e).__name__, "message": str(e), "line": err_line}
                err_snap["output"] = self.get_stdout_lines()
                if final_frame:
                    is_mod = (final_frame.f_code.co_name == '<module>')
                    err_snap["vars"] = serialize_scope(final_frame.f_locals)
                    err_snap["globals"] = {} if is_mod else serialize_scope(self.user_globals)
                    err_snap["callStack"] = self.get_call_stack_models(final_frame)
                    err_snap["depth"] = len(err_snap["callStack"])
                err_snap["changed"] = []
                if self.last_exception_snap_idx < self.posted_chunk_count:
                    self.post_message(json.dumps({
                        "type": "PATCH",
                        "idx": self.last_exception_snap_idx,
                        "event": "error",
                        "changed": [],
                        "story": err_snap["story"],
                        "explanation": err_snap["explanation"],
                        "error": err_snap["error"],
                        "vars": err_snap.get("vars", {}),
                        "globals": err_snap.get("globals", {}),
                        "output": err_snap.get("output", [])
                    }))
            else:
                is_mod = (final_frame.f_code.co_name == '<module>') if final_frame else True
                err_snap = {
                    "step": self.step_count + 1,
                    "line": err_line,
                    "stmt": self.analyzer.get_line_code(err_line).strip(),
                    "event": "error",
                    "vars": serialize_scope(final_frame.f_locals) if final_frame else {},
                    "globals": {} if is_mod else serialize_scope(self.user_globals),
                    "callStack": self.get_call_stack_models(final_frame) if final_frame else [],
                    "depth": len(self.get_call_stack_models(final_frame)) if final_frame else 0,
                    "changed": [],
                    "output": self.get_stdout_lines(),
                    "condition": None,
                    "iteration": None,
                    "story": f"⚠️ Runtime Error: {type(e).__name__}: {str(e)}",
                    "explanation": f"Execution halted: {type(e).__name__}: {str(e)}",
                    "bytecode": [],
                    "evalStack": [],
                    "error": {"type": type(e).__name__, "message": str(e), "line": err_line}
                }
                self.step_count += 1
                self.snapshots.append(err_snap)
                self.chunk_buffer.append(err_snap)
            self.flush_remaining_chunks()
            self.post_message(json.dumps({
                "type": "DONE",
                "status": "ERROR",
                "message": str(e),
                "total_steps": self.step_count
            }))
            return self.snapshots
        finally:
            sys.settrace(None)
            sys.stdout = old_stdout
            sys.stderr = old_stderr
            builtins.input = orig_input
            builtins.__import__ = orig_import

        # Normal successful completion: backfill all remaining pending steps
        self.backfill_all_pending()

        # Auto-flush any pending unclosed matplotlib figures (e.g. from df.plot() or plt.plot() without plt.show())
        try:
            if 'matplotlib.pyplot' in sys.modules:
                import matplotlib.pyplot as _auto_plt
                if _auto_plt.get_fignums():
                    _auto_plt.show()
        except Exception:
            pass

        if self.snapshots:
            self.snapshots[-1]["output"] = self.get_stdout_lines()
        self.flush_remaining_chunks()
        self.post_message(json.dumps({
            "type": "DONE",
            "status": "SUCCESS",
            "total_steps": self.step_count
        }))
        return self.snapshots


# Global singleton instance for worker reuse
_default_tracer = DevarenaTracer()

def run_code(code_str, stdin_queue=None, post_message_fn=None):
    if post_message_fn:
        _default_tracer.post_message = post_message_fn
    return _default_tracer.run(code_str, stdin_queue)
