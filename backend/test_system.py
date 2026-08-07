import time
from fastapi.testclient import TestClient
from app.main import app

def test_system():
    print("--- STARTING SYSTEM VERIFICATION TESTS ---")
    
    # 1. Test Order Creation
    payload = {
        "order_type": "dine_in",
        "table_number": "5",
        "customer_name": "Test Customer",
        "customer_phone": "+919876543210",
        "items": [
            {
                "menu_item_id": 1,
                "quantity": 2,
                "notes": "Extra hot"
            }
        ]
    }
    
    print("1. Creating order...")
    # Note: Backend server needs to be running or tested via TestClient
    from fastapi.testclient import TestClient
    from app.main import app
    client = TestClient(app)

    res = client.post("/api/v1/orders", json=payload)
    print("Create Order Response:", res.status_code)
    assert res.status_code == 200, res.text
    order_data = res.json()
    order_id = order_data["id"]
    order_number = order_data["order_number"]
    claim_code = order_data["claim_code"]
    status = order_data["status"]
    
    print(f"Order Created: #{order_number}, Status: {status}, Claim Code: {claim_code}")
    assert status == "pending", f"Expected pending status, got {status}"
    assert claim_code is not None, "Expected claim_code to be generated"
    assert len(claim_code) == 8, f"Expected 8-character claim code, got {len(claim_code)}"

    # 2. Test 60-Second Guard on KDS Accept
    print("\n2. Testing 60-Second Kitchen Accept Guard...")
    res_accept = client.put(f"/api/v1/orders/{order_id}/status", json={"status": "accepted"})
    print("Accept Status Code:", res_accept.status_code, "Detail:", res_accept.json().get("detail"))
    assert res_accept.status_code == 400, "Kitchen accept should be rejected during 60-second pending countdown"

    # 3. Test Order Payment
    print("\n3. Testing Payment...")
    res_pay = client.post(f"/api/v1/orders/{order_id}/payment?payment_method=cash")
    print("Payment Status Code:", res_pay.status_code)
    assert res_pay.status_code == 200, res_pay.text

    # 4. Test Customer Login & Receipt Claim
    print("\n4. Testing Receipt Claiming...")
    # Register customer
    test_email = f"streak_test_{int(time.time())}@chayakada.com"
    cust_res = client.post("/api/v1/auth/register", json={
        "email": test_email,
        "username": f"streakuser_{int(time.time())}",
        "full_name": "Streak Tester",
        "password": "password123",
        "role": "customer"
    })
    login_res = client.post("/api/v1/auth/login", json={
        "email": test_email,
        "password": "password123"
    })
    print("Login Response:", login_res.status_code, login_res.json())
    token = login_res.json()["access_token"]

    claim_res = client.post(
        "/api/v1/orders/claim-receipt",
        json={"claim_code": claim_code},
        headers={"Authorization": f"Bearer {token}"}
    )
    print("Claim Receipt Status Code:", claim_res.status_code, "Output:", claim_res.json())
    assert claim_res.status_code == 200, claim_res.text
    claim_data = claim_res.json()
    assert claim_data["status"] == "success"

    print("\n[SUCCESS] ALL BACKEND SYSTEM VERIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_system()
