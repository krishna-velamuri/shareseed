"""ShareSeed backend API tests"""
import os
import io
import uuid
import time
import requests
import pytest

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else "https://shareseed-app.preview.emergentagent.com"
API = f"{BASE_URL}/api"


def _unique_mobile():
    # Ensure unique 10-digit within +91 range
    return "+9198" + str(int(time.time() * 1000))[-8:]


@pytest.fixture(scope="module")
def user_a():
    mob = _unique_mobile()
    r = requests.post(f"{API}/auth/request-otp", json={"mobile": mob})
    assert r.status_code == 200, r.text
    otp = r.json()["otp"]
    r2 = requests.post(f"{API}/auth/verify-otp", json={"mobile": mob, "otp": otp})
    assert r2.status_code == 200, r2.text
    data = r2.json()
    assert data["is_new_user"] is True
    return {"token": data["token"], "user": data["user"], "mobile": mob}


@pytest.fixture(scope="module")
def user_b():
    time.sleep(0.01)
    mob = "+9197" + str(int(time.time() * 1000))[-8:]
    r = requests.post(f"{API}/auth/request-otp", json={"mobile": mob})
    assert r.status_code == 200
    otp = r.json()["otp"]
    r2 = requests.post(f"{API}/auth/verify-otp", json={"mobile": mob, "otp": otp})
    assert r2.status_code == 200
    return {"token": r2.json()["token"], "user": r2.json()["user"], "mobile": mob}


def auth_h(u):
    return {"Authorization": f"Bearer {u['token']}"}


# ---------- Basic ----------
class TestBasic:
    def test_root(self):
        r = requests.get(f"{API}/")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

    def test_donation_info(self):
        r = requests.get(f"{API}/donation-info")
        assert r.status_code == 200
        d = r.json()
        assert d["phone"] == "9071315222"
        assert "9071315222" in d["upi_id"]

    def test_stats(self):
        r = requests.get(f"{API}/stats")
        assert r.status_code == 200
        for k in ("total_listings", "total_users", "total_native", "total_rare", "total_requests"):
            assert k in r.json()


# ---------- OTP ----------
class TestOTP:
    def test_request_and_verify_creates_new_user(self, user_a):
        assert user_a["token"]
        assert user_a["user"]["mobile"] == user_a["mobile"]

    def test_admin_demo_credentials(self):
        r = requests.post(f"{API}/auth/request-otp", json={"mobile": "9071315222"})
        assert r.status_code == 200, r.text
        assert r.json()["otp"] == "666666"
        r2 = requests.post(f"{API}/auth/verify-otp", json={"mobile": "9071315222", "otp": "666666"})
        assert r2.status_code == 200, r2.text
        assert r2.json()["user"]["mobile"] == "+919071315222"
        assert r2.json()["user"]["name"] == "Admin"

    def test_verify_without_request_fails(self):
        mob = _unique_mobile()
        r = requests.post(f"{API}/auth/verify-otp", json={"mobile": mob, "otp": "123456"})
        assert r.status_code == 400

    def test_verify_wrong_otp_fails(self):
        mob = _unique_mobile()
        requests.post(f"{API}/auth/request-otp", json={"mobile": mob})
        r = requests.post(f"{API}/auth/verify-otp", json={"mobile": mob, "otp": "000000"})
        assert r.status_code == 400

    def test_invalid_mobile(self):
        r = requests.post(f"{API}/auth/request-otp", json={"mobile": "12"})
        assert r.status_code == 400

    def test_returning_user_not_new(self, user_a):
        r = requests.post(f"{API}/auth/request-otp", json={"mobile": user_a["mobile"]})
        otp = r.json()["otp"]
        r2 = requests.post(f"{API}/auth/verify-otp", json={"mobile": user_a["mobile"], "otp": otp})
        assert r2.status_code == 200
        assert r2.json()["is_new_user"] is False


# ---------- Auth protected ----------
class TestAuthProtected:
    def test_me_requires_auth(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code in (401, 403)

    def test_me_success(self, user_a):
        r = requests.get(f"{API}/auth/me", headers=auth_h(user_a))
        assert r.status_code == 200
        assert r.json()["id"] == user_a["user"]["id"]

    def test_create_listing_requires_auth(self):
        r = requests.post(f"{API}/listings", json={"seed_type": "vegetable", "seed_name": "Test"})
        assert r.status_code in (401, 403)

    def test_update_profile(self, user_a):
        r = requests.patch(f"{API}/auth/me", headers=auth_h(user_a),
                           json={"name": "Ashok", "place": "Bengaluru", "bio": "Gardener"})
        assert r.status_code == 200
        assert r.json()["name"] == "Ashok"
        assert r.json()["place"] == "Bengaluru"
        # GET-verify
        r2 = requests.get(f"{API}/auth/me", headers=auth_h(user_a))
        assert r2.json()["name"] == "Ashok"


# ---------- Listings ----------
class TestListings:
    listing_id = None

    def test_create_listing(self, user_a):
        payload = {"kind": "donate", "seed_type": "vegetable",
                   "seed_name": "TEST_Tomato", "variety": "Naati", "quantity": "20 seeds",
                   "is_native": True, "is_rare": False, "location": "Bengaluru",
                   "description": "Heirloom tomato"}
        r = requests.post(f"{API}/listings", headers=auth_h(user_a), json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["seed_name"] == "TEST_Tomato"
        assert d["is_native"] is True
        assert d["user_id"] == user_a["user"]["id"]
        TestListings.listing_id = d["id"]

    def test_get_listing(self):
        assert TestListings.listing_id
        r = requests.get(f"{API}/listings/{TestListings.listing_id}")
        assert r.status_code == 200
        assert r.json()["seed_name"] == "TEST_Tomato"
        assert "user" in r.json()

    def test_list_with_filter(self):
        r = requests.get(f"{API}/listings", params={"seed_type": "vegetable", "is_native": "true"})
        assert r.status_code == 200
        found = any(l["id"] == TestListings.listing_id for l in r.json())
        assert found

    def test_list_search_q(self):
        r = requests.get(f"{API}/listings", params={"q": "TEST_Tomato"})
        assert r.status_code == 200
        assert any(l["id"] == TestListings.listing_id for l in r.json())

    def test_list_kind_filter(self):
        r = requests.get(f"{API}/listings", params={"kind": "donate"})
        assert r.status_code == 200
        assert any(l["id"] == TestListings.listing_id for l in r.json())

    def test_non_owner_cannot_close(self, user_b):
        r = requests.patch(f"{API}/listings/{TestListings.listing_id}/close", headers=auth_h(user_b))
        assert r.status_code == 403

    def test_owner_close(self, user_a):
        # Create separate to close
        r = requests.post(f"{API}/listings", headers=auth_h(user_a),
                          json={"kind": "donate", "seed_type": "herb", "seed_name": "TEST_Basil"})
        lid = r.json()["id"]
        r2 = requests.patch(f"{API}/listings/{lid}/close", headers=auth_h(user_a))
        assert r2.status_code == 200
        r3 = requests.get(f"{API}/listings/{lid}")
        assert r3.json()["status"] == "closed"

    def test_owner_delete(self, user_a):
        r = requests.post(f"{API}/listings", headers=auth_h(user_a),
                          json={"kind": "share", "seed_type": "flower", "seed_name": "TEST_Marigold"})
        lid = r.json()["id"]
        r2 = requests.delete(f"{API}/listings/{lid}", headers=auth_h(user_a))
        assert r2.status_code == 200
        r3 = requests.get(f"{API}/listings/{lid}")
        assert r3.status_code == 404


# ---------- Requests ----------
class TestRequests:
    request_id = None

    def test_create_request(self, user_b):
        r = requests.post(f"{API}/requests", headers=auth_h(user_b),
                          json={"seed_type": "vegetable", "seed_name": "TEST_Chilli",
                                "quantity_needed": "10", "location": "Chennai"})
        assert r.status_code == 200
        TestRequests.request_id = r.json()["id"]

    def test_get_request(self):
        r = requests.get(f"{API}/requests/{TestRequests.request_id}")
        assert r.status_code == 200
        assert r.json()["seed_name"] == "TEST_Chilli"

    def test_list_requests(self):
        r = requests.get(f"{API}/requests")
        assert r.status_code == 200
        assert any(x["id"] == TestRequests.request_id for x in r.json())


# ---------- Messages ----------
class TestMessages:
    def test_send_message_on_listing(self, user_a, user_b):
        # user_b messages user_a's listing
        assert TestListings.listing_id
        r = requests.post(f"{API}/messages", headers=auth_h(user_b),
                          json={"listing_id": TestListings.listing_id, "message": "Hi, can I get some?"})
        assert r.status_code == 200, r.text
        # user_a sees it in inbox
        inbox = requests.get(f"{API}/messages/inbox", headers=auth_h(user_a))
        assert inbox.status_code == 200
        assert any(m["message"] == "Hi, can I get some?" for m in inbox.json())

    def test_cannot_message_own_listing(self, user_a):
        r = requests.post(f"{API}/messages", headers=auth_h(user_a),
                          json={"listing_id": TestListings.listing_id, "message": "self"})
        assert r.status_code == 400


# ---------- Leaderboard ----------
class TestLeaderboard:
    def test_leaderboard_scoring(self, user_a):
        # Build known-score user by creating listings this month
        # Already: 1 native (score 3) + 1 closed non-native (score 1) = total 2 listings, 1 native
        # Score for user_a >= 1 + 2*1 = 3
        r = requests.get(f"{API}/leaderboard")
        assert r.status_code == 200
        data = r.json()
        assert "leaders" in data
        row = next((x for x in data["leaders"] if x["user_id"] == user_a["user"]["id"]), None)
        assert row is not None
        expected = row["total_listings"] + 2 * row["native_count"] + 3 * row["rare_count"]
        assert row["score"] == expected


# ---------- Upload ----------
class TestUpload:
    def test_upload_and_download(self, user_a):
        # 1x1 JPEG
        jpg = bytes.fromhex(
            "ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707"
            "07090908080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c"
            "1c2837292c30313434341f27393d38323c2e333432ffc0000b0801000101011100ffc4"
            "001f0000010501010101010100000000000000000102030405060708090a0bffc400b5"
            "10000201030302040305050404000001007d01020300041105122131410613516107"
            "227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffda0008010100003f00fbffd9"
        )
        files = {"file": ("test.jpg", io.BytesIO(jpg), "image/jpeg")}
        r = requests.post(f"{API}/upload", headers=auth_h(user_a), files=files)
        if r.status_code == 503:
            pytest.skip("Object storage not available")
        assert r.status_code == 200, r.text
        path = r.json()["path"]
        assert path
        # download
        r2 = requests.get(f"{API}/files/{path}")
        assert r2.status_code == 200
        assert r2.headers.get("Content-Type", "").startswith("image/")
        assert len(r2.content) > 0

    def test_upload_requires_auth(self):
        r = requests.post(f"{API}/upload", files={"file": ("x.jpg", b"x", "image/jpeg")})
        assert r.status_code in (401, 403)
