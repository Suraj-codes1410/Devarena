# CBSE Class 12 IP (065): Comparative Bar Chart
import matplotlib.pyplot as plt

exams = ['Unit Test', 'Mid-Term', 'Pre-Board']
cs_marks = [82, 88, 94]
ip_marks = [76, 85, 91]

plt.figure(figsize=(7, 4.5))
plt.bar(exams, cs_marks, width=0.35, label='CS (083)', color='#38bdf8', align='center')
plt.bar(exams, ip_marks, width=0.35, label='IP (065)', color='#f59e0b', align='edge', alpha=0.85)

plt.title('Academic Score Comparison (Class 12)', fontsize=13, fontweight='bold')
plt.xlabel('Examination Terms', fontsize=11)
plt.ylabel('Average Score (%)', fontsize=11)
plt.ylim(0, 100)
plt.legend(loc='upper left')
plt.grid(True, linestyle='--', alpha=0.5)

print("Displaying Comparative Bar Chart...")
plt.show()
