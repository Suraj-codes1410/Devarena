"""
DevArena Tracer Comprehensive Unit Test Suite (test_tracer.py)
Validates all requirements specified in docs/real-python-engine.md Section 11:

 1. test_recursion_depth: fact(5) depth == 5 matching len(callStack)
 2. test_aliasing: a = [1, 2]; b = a; b.append(3) with id(a) == id(b) and a.length == 3
 3. test_mutation_in_place: in-place list and dict mutations in changed
 4. test_step_cap_base_exception: DevarenaStepLimit subclasses BaseException, hits 2000 cap
 5. test_try_except_finally: handled exception informational step, except & finally run, status SUCCESS
 6. test_unwinding_collapsed: nested calls unwinding collapsed into single raise + single terminal error
 7. test_backfill_in_chunk_buffer_vs_patch: Path A (in-buffer) vs Path B (PATCH message)
 8. test_main_thread_patch_queue: simulates main-thread queue for early PATCH before CHUNK
 9. test_syntax_error_pre_compile: compile() failure path with invalid syntax
10. test_genexpr_frame_filtered: genexpr filtered from callStack frames
11. test_json_string_protocol: all worker messages posted as JSON strings
12. test_non_string_dict_keys: non-string dict keys preserved via ValueObject entries
13. test_float_repr: canonical repr() for floats (5.0, 0.1, 3.14159)
14. test_stdin_eof: empty stdin queue raises educational EOFError
15. test_large_int_serialization: large ints (> 2^53-1) serialized as string with is_bigint
16. test_import_allowed_modules: random, os, copy succeed
17. test_import_restricted_socket: socket raises ImportError
18. test_oop_init: class instantiation and instance attribute serialization
19. test_condition_inference_elif_else_and_loop_exit: condition inference for if/elif/else/while-exit
20. test_single_namespace_mutual_recursion: mutual recursion in single namespace dict
21. test_mutation_beyond_truncation_window_detected: length & hash detect mutations beyond 50-item cap
22. test_single_return_step_structure: single return snapshot matching JS engine
"""

import unittest
import json
import os
from tracer import DevarenaTracer, DevarenaStepLimit, serialize_val, diff_scope


class TestDevarenaTracer(unittest.TestCase):

    def setUp(self):
        self.raw_posted_strings = []
        self.posted_messages = []

        def mock_post(msg_str):
            self.raw_posted_strings.append(msg_str)
            self.posted_messages.append(json.loads(msg_str))

        self.tracer = DevarenaTracer(post_message_fn=mock_post)

    # --------------------------------------------------------------------------
    # 1. test_recursion_depth
    # --------------------------------------------------------------------------
    def test_recursion_depth(self):
        """Computes fact(5) and verifies stack depth reaches exactly 5, matching len(callStack)."""
        code = (
            "def fact(n):\n"
            "    if n <= 1:\n"
            "        return 1\n"
            "    return n * fact(n - 1)\n"
            "ans = fact(5)\n"
        )
        snaps = self.tracer.run(code)
        ans_snap = [s for s in snaps if "ans = fact(5)" in s["stmt"] and s["event"] == "assign"][0]
        self.assertEqual(ans_snap["vars"]["ans"]["value"], 120)
        max_depth = max(s["depth"] for s in snaps)
        self.assertEqual(max_depth, 5)
        for s in snaps:
            self.assertEqual(s["depth"], len(s["callStack"]))

    # --------------------------------------------------------------------------
    # 2. test_aliasing
    # --------------------------------------------------------------------------
    def test_aliasing(self):
        """Runs a = [1, 2]; b = a; b.append(3) and asserts id(a) == id(b) and a.length == 3."""
        code = (
            "a = [1, 2]\n"
            "b = a\n"
            "b.append(3)\n"
        )
        snaps = self.tracer.run(code)
        last = snaps[-1]
        self.assertEqual(last["vars"]["a"]["id"], last["vars"]["b"]["id"])
        self.assertEqual(last["vars"]["a"]["length"], 3)
        self.assertEqual(last["vars"]["b"]["length"], 3)
        self.assertEqual(last["vars"]["a"]["display"], "[1, 2, 3]")

    # --------------------------------------------------------------------------
    # 3. test_mutation_in_place
    # --------------------------------------------------------------------------
    def test_mutation_in_place(self):
        """Verifies in-place list and dict mutations correctly back-fill changed and updated values."""
        code = (
            "arr = [10, 20]\n"
            "arr.append(30)\n"
            "dct = {'x': 1}\n"
            "dct['y'] = 2\n"
        )
        snaps = self.tracer.run(code)
        append_snap = next(s for s in snaps if "append(30)" in s["stmt"])
        self.assertIn("arr", append_snap["changed"])
        self.assertEqual(append_snap["vars"]["arr"]["display"], "[10, 20, 30]")

        dict_snap = next(s for s in snaps if "dct['y'] = 2" in s["stmt"])
        self.assertIn("dct", dict_snap["changed"])
        self.assertEqual(len(dict_snap["vars"]["dct"]["entries"]), 2)

    # --------------------------------------------------------------------------
    # 4. test_step_cap_base_exception
    # --------------------------------------------------------------------------
    def test_step_cap_base_exception(self):
        """Asserts DevarenaStepLimit subclasses BaseException and fires at step 2000."""
        self.assertTrue(issubclass(DevarenaStepLimit, BaseException))
        self.assertFalse(issubclass(DevarenaStepLimit, Exception))

        # Infinite loop with bare except Exception must NOT catch DevarenaStepLimit
        code = (
            "x = 0\n"
            "try:\n"
            "    while True:\n"
            "        x += 1\n"
            "except Exception:\n"
            "    x = -999\n"
        )
        snaps = self.tracer.run(code)
        done_msg = next((m for m in self.posted_messages if m.get("type") == "DONE"), None)
        self.assertIsNotNone(done_msg)
        self.assertEqual(done_msg["status"], "STEP_LIMIT")
        self.assertEqual(len(snaps), 2000)

    # --------------------------------------------------------------------------
    # 5. test_try_except_finally
    # --------------------------------------------------------------------------
    def test_try_except_finally(self):
        """Handled exception emits an informational step, executes except and finally, finishes cleanly."""
        code = (
            "try:\n"
            "    div = 1 / 0\n"
            "except ZeroDivisionError:\n"
            "    x = 42\n"
            "finally:\n"
            "    y = 99\n"
        )
        snaps = self.tracer.run(code)
        done_msg = next((m for m in self.posted_messages if m.get("type") == "DONE"), None)
        self.assertEqual(done_msg["status"], "SUCCESS")

        # Handled exception emits informational step, NOT a terminal error
        exc_snap = next((s for s in snaps if s["event"] == "exception"), None)
        self.assertIsNotNone(exc_snap)
        self.assertIn("ZeroDivisionError", exc_snap["story"])

        # Check except and finally variables
        last = snaps[-1]
        self.assertEqual(last["vars"]["x"]["value"], 42)
        self.assertEqual(last["vars"]["y"]["value"], 99)

    # --------------------------------------------------------------------------
    # 6. test_unwinding_collapsed
    # --------------------------------------------------------------------------
    def test_unwinding_collapsed(self):
        """Nested calls raising unhandled exception collapse unwinding events into single terminal error."""
        code = (
            "def outer():\n"
            "    a = 10\n"
            "    middle()\n"
            "\n"
            "def middle():\n"
            "    b = 20\n"
            "    inner()\n"
            "\n"
            "def inner():\n"
            "    raise ValueError('Something failed')\n"
            "\n"
            "outer()\n"
        )
        snaps = self.tracer.run(code)
        done_msg = next((m for m in self.posted_messages if m.get("type") == "DONE"), None)
        self.assertEqual(done_msg["status"], "ERROR")

        # Task 5: Verify unhandled exception step is merged into the single terminal error snapshot
        exc_steps = [s for s in snaps if s["event"] == "exception"]
        self.assertEqual(len(exc_steps), 0)

        err_steps = [s for s in snaps if s["event"] == "error"]
        self.assertEqual(len(err_steps), 1)

        # Terminal snapshot is the unhandled error snapshot
        last = snaps[-1]
        self.assertEqual(last["event"], "error")
        self.assertEqual(last["error"]["type"], "ValueError")
        self.assertIn("Something failed", last["error"]["message"])

    # --------------------------------------------------------------------------
    # 7. test_backfill_in_chunk_buffer_vs_patch
    # --------------------------------------------------------------------------
    def test_backfill_in_chunk_buffer_vs_patch(self):
        """Verifies Path A (in-buffer mutation) vs Path B (PATCH message across chunk boundary)."""
        # Test with stream_flush_on_line=False to verify chunk-boundary thresholding
        tracer_buffered = DevarenaTracer(post_message_fn=self.tracer.post_message, stream_flush_on_line=False)

        # Path A: short run within single chunk (< 50 steps)
        self.posted_messages.clear()
        tracer_buffered.run("x = 1\ny = 2\nz = x + y\n")
        patch_msgs_short = [m for m in self.posted_messages if m.get("type") == "PATCH"]
        self.assertEqual(len(patch_msgs_short), 0)

        # Path B: long run spanning beyond CHUNK_SIZE=50
        self.posted_messages.clear()
        code_long = (
            "def compute():\n"
            "    s = 0\n"
            "    for i in range(60):\n"
            "        s += i\n"
            "    return s\n"
            "ans = compute()\n"
        )
        tracer_buffered.run(code_long)
        patch_msgs_long = [m for m in self.posted_messages if m.get("type") == "PATCH"]
        self.assertGreater(len(patch_msgs_long), 0)

    # --------------------------------------------------------------------------
    # 8. test_main_thread_patch_queue
    # --------------------------------------------------------------------------
    def test_main_thread_patch_queue(self):
        """Simulates main thread queueing: PATCH arriving before CHUNK containing its index merges correctly."""
        # Simulated message arrival order: PATCH for idx 5 arrive before CHUNK [0..9]
        pending_patches = {}
        main_snapshots = []

        raw_patch = {
            "type": "PATCH",
            "idx": 2,
            "vars": {"total": {"type": "int", "value": 100, "display": "100"}},
            "globals": {"total": {"type": "int", "value": 100, "display": "100"}},
            "changed": ["total"]
        }

        # Step 1: PATCH arrives early (main_snapshots is empty)
        idx = raw_patch["idx"]
        clean_patch = {k: v for k, v in raw_patch.items() if k not in ("type", "idx")}
        if idx < len(main_snapshots):
            main_snapshots[idx].update(clean_patch)
        else:
            pending_patches[idx] = clean_patch

        self.assertIn(2, pending_patches)

        # Step 2: CHUNK arrives containing snapshots [0, 1, 2]
        incoming_chunk = [
            {"step": 1, "line": 1, "vars": {}},
            {"step": 2, "line": 2, "vars": {}},
            {"step": 3, "line": 3, "vars": {}}
        ]
        start_idx = len(main_snapshots)
        main_snapshots.extend(incoming_chunk)
        for i in range(start_idx, len(main_snapshots)):
            if i in pending_patches:
                main_snapshots[i].update(pending_patches.pop(i))

        self.assertEqual(len(pending_patches), 0)
        self.assertEqual(main_snapshots[2]["vars"]["total"]["value"], 100)
        self.assertNotIn("type", main_snapshots[2])
        self.assertNotIn("idx", main_snapshots[2])

    # --------------------------------------------------------------------------
    # 9. test_syntax_error_pre_compile
    # --------------------------------------------------------------------------
    def test_syntax_error_pre_compile(self):
        """SyntaxError fails during compile() before tracing, emitting error snapshot."""
        invalid_code = "for i in range(10)\n    pass"
        snaps = self.tracer.run(invalid_code)
        self.assertEqual(len(snaps), 1)
        err_snap = snaps[0]
        self.assertEqual(err_snap["event"], "error")
        self.assertEqual(err_snap["error"]["type"], "SyntaxError")
        self.assertEqual(err_snap["line"], 1)

    # --------------------------------------------------------------------------
    # 10. test_genexpr_frame_filtered
    # --------------------------------------------------------------------------
    def test_genexpr_frame_filtered(self):
        """Generator expression <genexpr> does not spawn call frames or pollute trace."""
        code = (
            "nums = [1, 2, 3]\n"
            "total = sum(x * x for x in nums)\n"
        )
        snaps = self.tracer.run(code)
        for s in snaps:
            self.assertEqual(s["depth"], 0)
        total_snap = next(s for s in snaps if "total = sum" in s["stmt"])
        self.assertEqual(total_snap["vars"]["total"]["value"], 14)

    # --------------------------------------------------------------------------
    # 11. test_json_string_protocol
    # --------------------------------------------------------------------------
    def test_json_string_protocol(self):
        """Verifies that all messages sent across the worker boundary are serialized as JSON strings."""
        code = "a = 1\nb = 2\nc = a + b\n"
        self.tracer.run(code)
        self.assertGreater(len(self.raw_posted_strings), 0)
        for msg_str in self.raw_posted_strings:
            self.assertIsInstance(msg_str, str)
            parsed = json.loads(msg_str)
            self.assertIn("type", parsed)

    # --------------------------------------------------------------------------
    # 12. test_non_string_dict_keys
    # --------------------------------------------------------------------------
    def test_non_string_dict_keys(self):
        """Serializes dictionary with int and tuple keys {1: 'a', (2, 3): 'b'} via ValueObject entries."""
        code = "dct = {1: 'num', (2, 3): 'coord'}\n"
        snaps = self.tracer.run(code)
        last = snaps[-1]
        dct_val = last["vars"]["dct"]
        self.assertEqual(dct_val["type"], "dict")
        self.assertEqual(len(dct_val["entries"]), 2)
        self.assertEqual(dct_val["entries"][0]["key"]["type"], "int")
        self.assertEqual(dct_val["entries"][1]["key"]["type"], "tuple")

    # --------------------------------------------------------------------------
    # 13. test_float_repr
    # --------------------------------------------------------------------------
    def test_float_repr(self):
        """Verifies floats format with canonical repr() (5.0, 0.1, 3.14159)."""
        code = (
            "f1 = 5.0\n"
            "f2 = 0.1\n"
            "f3 = 3.14159\n"
        )
        snaps = self.tracer.run(code)
        last = snaps[-1]
        self.assertEqual(last["vars"]["f1"]["display"], "5.0")
        self.assertEqual(last["vars"]["f2"]["display"], "0.1")
        self.assertEqual(last["vars"]["f3"]["display"], "3.14159")

    # --------------------------------------------------------------------------
    # 14. test_stdin_eof
    # --------------------------------------------------------------------------
    def test_stdin_eof(self):
        """Verifies that an empty input queue raises clean EOFError with an educational message."""
        code = (
            "val1 = input()\n"
            "val2 = input()\n"
        )
        snaps = self.tracer.run(code, stdin_queue=["first"])
        last = snaps[-1]
        self.assertEqual(last["event"], "error")
        self.assertEqual(last["error"]["type"], "EOFError")
        self.assertIn("EOF when reading a line", last["error"]["message"])

    # --------------------------------------------------------------------------
    # 15. test_large_int_serialization
    # --------------------------------------------------------------------------
    def test_large_int_serialization(self):
        """Serializes 2^100 and asserts type == 'int' and value is string with is_bigint: true."""
        code = "big_val = 2 ** 100\n"
        snaps = self.tracer.run(code)
        last = snaps[-1]
        big_obj = last["vars"]["big_val"]
        self.assertEqual(big_obj["type"], "int")
        self.assertTrue(big_obj.get("is_bigint"))
        self.assertIsInstance(big_obj["value"], str)
        self.assertEqual(int(big_obj["value"]), 2 ** 100)

    # --------------------------------------------------------------------------
    # 16. test_import_allowed_modules
    # --------------------------------------------------------------------------
    def test_import_allowed_modules(self):
        """Verifies import random, import os, and import copy succeed from <devarena>."""
        code = (
            "import random\n"
            "import os\n"
            "import copy\n"
            "num = random.randint(1, 10)\n"
            "cloned = copy.deepcopy([10, 20])\n"
            "base_name = os.path.basename('/tmp/file.py')\n"
        )
        snaps = self.tracer.run(code)
        done_msg = next((m for m in self.posted_messages if m.get("type") == "DONE"), None)
        self.assertEqual(done_msg["status"], "SUCCESS")
        last = snaps[-1]
        self.assertEqual(last["vars"]["base_name"]["value"], "file.py")

    # --------------------------------------------------------------------------
    # 17. test_import_restricted_socket
    # --------------------------------------------------------------------------
    def test_import_restricted_socket(self):
        """Verifies import socket from <devarena> raises ImportError with curriculum message."""
        code = "import socket\n"
        snaps = self.tracer.run(code)
        last = snaps[-1]
        self.assertEqual(last["event"], "error")
        self.assertEqual(last["error"]["type"], "ImportError")
        self.assertIn("restricted in DevArena Studio", last["error"]["message"])

    # --------------------------------------------------------------------------
    # 18. test_oop_init
    # --------------------------------------------------------------------------
    def test_oop_init(self):
        """Traces class instantiation and verifies instance attributes are serialized."""
        code = (
            "class Student:\n"
            "    def __init__(self, name, marks):\n"
            "        self.name = name\n"
            "        self.marks = marks\n"
            "\n"
            "s1 = Student('Aarav', 95)\n"
        )
        snaps = self.tracer.run(code)
        done_msg = next((m for m in self.posted_messages if m.get("type") == "DONE"), None)
        self.assertEqual(done_msg["status"], "SUCCESS")
        s1_snap = [s for s in snaps if "s1 = Student" in s["stmt"] and s["event"] == "assign"][0]
        s1_obj = s1_snap["vars"]["s1"]
        self.assertEqual(s1_obj["type"], "Student")
        self.assertIn("name", s1_obj["value"])
        self.assertEqual(s1_obj["value"]["name"]["value"], "Aarav")
        self.assertEqual(s1_obj["value"]["marks"]["value"], 95)

    # --------------------------------------------------------------------------
    # 19. test_condition_inference_elif_else_and_loop_exit
    # --------------------------------------------------------------------------
    def test_condition_inference_elif_else_and_loop_exit(self):
        """Verifies condition result (True/False) for if/elif/else and while loop exit."""
        code = (
            "score = 75\n"
            "if score >= 90:\n"
            "    res = 'A'\n"
            "elif score >= 70:\n"
            "    res = 'B'\n"
            "else:\n"
            "    res = 'C'\n"
            "\n"
            "count = 0\n"
            "while count < 2:\n"
            "    count += 1\n"
        )
        snaps = self.tracer.run(code)
        # 1. 'if score >= 90:' -> False
        if_snap = next(s for s in snaps if s["line"] == 2)
        self.assertIsNotNone(if_snap["condition"])
        self.assertFalse(if_snap["condition"]["result"])

        # 2. 'elif score >= 70:' -> True
        elif_snap = next(s for s in snaps if s["line"] == 4)
        self.assertIsNotNone(elif_snap["condition"])
        self.assertTrue(elif_snap["condition"]["result"])

        # 3. While loop: first 2 iterations True, final test False
        while_snaps = [s for s in snaps if s["line"] == 10]
        self.assertEqual(len(while_snaps), 3)
        self.assertTrue(while_snaps[0]["condition"]["result"])
        self.assertTrue(while_snaps[1]["condition"]["result"])
        self.assertFalse(while_snaps[2]["condition"]["result"])

    # --------------------------------------------------------------------------
    # 20. test_single_namespace_mutual_recursion
    # --------------------------------------------------------------------------
    def test_single_namespace_mutual_recursion(self):
        """Two mutually recursive functions resolve cleanly in user_globals."""
        code = (
            "def is_even(n):\n"
            "    if n == 0:\n"
            "        return True\n"
            "    return is_odd(n - 1)\n"
            "\n"
            "def is_odd(n):\n"
            "    if n == 0:\n"
            "        return False\n"
            "    return is_even(n - 1)\n"
            "\n"
            "res = is_even(4)\n"
        )
        snaps = self.tracer.run(code)
        res_snap = [s for s in snaps if "res = is_even" in s["stmt"] and s["event"] == "assign"][0]
        self.assertEqual(res_snap["vars"]["res"]["value"], True)

    # --------------------------------------------------------------------------
    # 21. test_mutation_beyond_truncation_window_detected
    # --------------------------------------------------------------------------
    def test_mutation_beyond_truncation_window_detected(self):
        """Appends element 60 to a 60-element list. Mutation detected via length and hash."""
        code = (
            "big_list = list(range(60))\n"
            "big_list.append(999)\n"
            "flag = True\n"
        )
        snaps = self.tracer.run(code)
        append_snap = next(s for s in snaps if "append(999)" in s["stmt"])
        self.assertIn("big_list", append_snap["changed"])
        self.assertEqual(append_snap["vars"]["big_list"]["length"], 61)

    # --------------------------------------------------------------------------
    # 22. test_single_return_step_structure
    # --------------------------------------------------------------------------
    def test_single_return_step_structure(self):
        """Verifies only one snapshot is emitted for a return (no doubled return)."""
        code = (
            "def add(a, b):\n"
            "    ans = a + b\n"
            "    return ans\n"
            "\n"
            "res = add(2, 3)\n"
        )
        snaps = self.tracer.run(code)
        return_snaps = [s for s in snaps if s["event"] == "return"]
        self.assertEqual(len(return_snaps), 1)
        self.assertEqual(return_snaps[0]["return_value"]["value"], 5)

    # --------------------------------------------------------------------------
    # 23. test_changed_fingerprint_at_index_70
    # --------------------------------------------------------------------------
    def test_changed_fingerprint_at_index_70(self):
        """Replaces element at index 70 in a 100-element list. Full fingerprint detects change in-place."""
        code = (
            "arr = list(range(100))\n"
            "arr[70] = 999\n"
        )
        snaps = self.tracer.run(code)
        mutate_snap = next(s for s in snaps if "arr[70] = 999" in s["stmt"])
        self.assertIn("arr", mutate_snap["changed"])

    # --------------------------------------------------------------------------
    # 24. test_unhandled_exception_single_error_snapshot
    # --------------------------------------------------------------------------
    def test_unhandled_exception_single_error_snapshot(self):
        """Top-level unhandled exception produces exactly 1 terminal error snapshot (no extra exception step)."""
        code = "1 / 0\n"
        snaps = self.tracer.run(code)
        exc_snaps = [s for s in snaps if s["event"] == "exception"]
        err_snaps = [s for s in snaps if s["event"] == "error"]
        self.assertEqual(len(exc_snaps), 0)
        self.assertEqual(len(err_snaps), 1)
        self.assertEqual(err_snaps[0]["error"]["type"], "ZeroDivisionError")

    # --------------------------------------------------------------------------
    # 25. test_handled_exception_retains_informational_step
    # --------------------------------------------------------------------------
    def test_handled_exception_retains_informational_step(self):
        """Handled exception retains informational exception step and finishes with SUCCESS."""
        code = (
            "try:\n"
            "    x = 1 / 0\n"
            "except ZeroDivisionError:\n"
            "    handled = True\n"
        )
        snaps = self.tracer.run(code)
        done_msg = next((m for m in self.posted_messages if m.get("type") == "DONE"), None)
        self.assertEqual(done_msg["status"], "SUCCESS")
        exc_snaps = [s for s in snaps if s["event"] == "exception"]
        err_snaps = [s for s in snaps if s["event"] == "error"]
        self.assertEqual(len(exc_snaps), 1)
        self.assertEqual(len(err_snaps), 0)


    # --------------------------------------------------------------------------
    # 26. test_if_cond_return_taken
    # --------------------------------------------------------------------------
    def test_if_cond_return_taken(self):
        """Branch condition evaluates to True when body returns immediately."""
        code = (
            "def check_pos(x):\n"
            "    if x > 0:\n"
            "        return True\n"
            "    return False\n"
            "\n"
            "ans = check_pos(5)\n"
        )
        snaps = self.tracer.run(code)
        branch_snap = next(s for s in snaps if "if x > 0:" in s["stmt"])
        self.assertIsNotNone(branch_snap["condition"])
        self.assertTrue(branch_snap["condition"]["result"])
        self.assertIn("True", branch_snap["story"])

    # --------------------------------------------------------------------------
    # 27. test_if_cond_return_not_taken
    # --------------------------------------------------------------------------
    def test_if_cond_return_not_taken(self):
        """Branch condition evaluates to False when body is skipped and fallthrough returns."""
        code = (
            "def check_pos(x):\n"
            "    if x > 0:\n"
            "        return True\n"
            "    return False\n"
            "\n"
            "ans = check_pos(-5)\n"
        )
        snaps = self.tracer.run(code)
        branch_snap = next(s for s in snaps if "if x > 0:" in s["stmt"])
        self.assertIsNotNone(branch_snap["condition"])
        self.assertFalse(branch_snap["condition"]["result"])
        self.assertIn("False", branch_snap["story"])


if __name__ == "__main__":
    unittest.main()
