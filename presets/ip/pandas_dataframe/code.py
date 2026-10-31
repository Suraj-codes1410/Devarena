# CBSE Class 12 IP (065): Pandas DataFrame Visualization
import pandas as pd
import matplotlib.pyplot as plt

data = {
    'City': ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata'],
    'Pollution_Index': [320, 185, 95, 210]
}

df = pd.DataFrame(data)
print("Pandas DataFrame:")
print(df)

plt.figure(figsize=(7, 4.5))
plt.bar(df['City'], df['Pollution_Index'], color=['#ef4444', '#f59e0b', '#10b981', '#f97316'])

plt.title('Air Quality Index (AQI) by Metro City', fontsize=13, fontweight='bold')
plt.xlabel('Metro City', fontsize=11)
plt.ylabel('AQI Value', fontsize=11)
plt.grid(axis='y', linestyle='--', alpha=0.5)

print("\nDisplaying City AQI Analysis Plot...")
plt.show()
