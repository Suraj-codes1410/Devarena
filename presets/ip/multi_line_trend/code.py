# CBSE Class 12 IP (065): Multi-Line Trend Chart
import matplotlib.pyplot as plt

quarters = ['Q1', 'Q2', 'Q3', 'Q4']
revenue_2025 = [45, 52, 58, 65]
revenue_2026 = [50, 61, 70, 82]

plt.figure(figsize=(7, 4.5))
plt.plot(quarters, revenue_2025, marker='o', color='#94a3b8', linestyle='--', linewidth=2, label='FY 2024-25')
plt.plot(quarters, revenue_2026, marker='s', color='#10b981', linestyle='-', linewidth=2.5, label='FY 2025-26')

plt.title('Quarterly Revenue Growth (in Lakhs ₹)', fontsize=13, fontweight='bold')
plt.xlabel('Financial Quarters', fontsize=11)
plt.ylabel('Revenue (Lakhs)', fontsize=11)
plt.legend()
plt.grid(True, alpha=0.6)

print("Displaying Quarterly Revenue Trend Plot...")
plt.show()
