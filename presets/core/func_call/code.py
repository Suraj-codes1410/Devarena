# CBSE Class 12: Functions & Local Call Stack
def compute_bill(price, tax_rate):
    tax_amount = price * tax_rate
    return price + tax_amount

bill = compute_bill(500, 0.18)
print("Total Bill:", bill)
