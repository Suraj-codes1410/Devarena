# CBSE Class 12 IP (065): Student Marks Frequency Distribution
import matplotlib.pyplot as plt

# Marks obtained by 30 students in IP Board Pre-Board Exam
scores = [45, 52, 55, 62, 65, 68, 71, 72, 75, 78, 80, 82, 83, 85, 85,
          87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 98, 99, 100]

intervals = [40, 50, 60, 70, 80, 90, 100]

plt.figure(figsize=(7, 4.5))
plt.hist(scores, bins=intervals, color='#8b5cf6', edgecolor='#1e1b4b', linewidth=1.2, rwidth=0.9)

plt.title('Pre-Board Score Frequency Distribution', fontsize=13, fontweight='bold')
plt.xlabel('Score Intervals (%)', fontsize=11)
plt.ylabel('Number of Students', fontsize=11)
plt.grid(axis='y', linestyle='--', alpha=0.6)

print("Displaying Frequency Histogram...")
plt.show()
