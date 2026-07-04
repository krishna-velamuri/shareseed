"""Iteration 2 tests: comments & avatar upload"""
import io
import os
import time
import requests
import pytest

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else "https://shareseed-app.preview.emergentagent.com"
API = f"{BASE_URL}/api"


def _mk_user(prefix="+9196"):
    mob = prefix + str(int(time.time() * 1000))[-8:]
    time.sleep(0.01)
    r = requests.post(f"{API}/auth/request-otp", json={"mobile": mob})
    assert r.status_code == 200, r.text
    otp = r.json()["otp"]
    r2 = requests.post(f"{API}/auth/verify-otp", json={"mobile": mob, "otp": otp})
    assert r2.status_code == 200
    return {"token": r2.json()["token"], "user": r2.json()["user"], "mobile": mob}


def h(u):
    return {"Authorization": f"Bearer {u['token']}"}


@pytest.fixture(scope="module")
def ua():
    return _mk_user("+9196")


@pytest.fixture(scope="module")
def ub():
    return _mk_user("+9195")


@pytest.fixture(scope="module")
def listing(ua):
    r = requests.post(f"{API}/listings", headers=h(ua), json={
        "kind": "donate", "seed_type": "vegetable", "seed_name": "TEST_CommentListing"
    })
    assert r.status_code == 200
    return r.json()


@pytest.fixture(scope="module")
def req_obj(ub):
    r = requests.post(f"{API}/requests", headers=h(ub), json={
        "seed_type": "vegetable", "seed_name": "TEST_CommentReq"
    })
    assert r.status_code == 200
    return r.json()


# ---------- Comments: listings ----------
class TestListingComments:
    def test_empty_list(self, listing):
        r = requests.get(f"{API}/listings/{listing['id']}/comments")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_post_requires_auth(self, listing):
        r = requests.post(f"{API}/listings/{listing['id']}/comments", json={"text": "hi"})
        assert r.status_code in (401, 403)

    def test_post_and_read(self, listing, ua, ub):
        # ua posts first
        r1 = requests.post(f"{API}/listings/{listing['id']}/comments",
                           headers=h(ua), json={"text": "first"})
        assert r1.status_code == 200, r1.text
        d1 = r1.json()
        assert d1["text"] == "first"
        assert d1["user"]["id"] == ua["user"]["id"]
        assert "avatar_url" in d1["user"]

        time.sleep(0.05)
        r2 = requests.post(f"{API}/listings/{listing['id']}/comments",
                           headers=h(ub), json={"text": "second"})
        assert r2.status_code == 200
        d2 = r2.json()

        # GET returns oldest first
        r = requests.get(f"{API}/listings/{listing['id']}/comments")
        assert r.status_code == 200
        arr = r.json()
        ids = [c["id"] for c in arr]
        assert d1["id"] in ids and d2["id"] in ids
        assert ids.index(d1["id"]) < ids.index(d2["id"])

        # store for later
        TestListingComments.c_ua = d1
        TestListingComments.c_ub = d2

    def test_empty_text_400(self, listing, ua):
        r = requests.post(f"{API}/listings/{listing['id']}/comments",
                          headers=h(ua), json={"text": "   "})
        assert r.status_code == 400

    def test_nonexistent_listing_returns_empty_list(self):
        r = requests.get(f"{API}/listings/does-not-exist/comments")
        assert r.status_code == 200
        assert r.json() == []

    def test_post_on_nonexistent_listing_404(self, ua):
        r = requests.post(f"{API}/listings/does-not-exist/comments",
                          headers=h(ua), json={"text": "hey"})
        assert r.status_code == 404

    def test_delete_others_403(self, ua):
        # ua tries to delete ub's comment
        r = requests.delete(f"{API}/comments/{TestListingComments.c_ub['id']}", headers=h(ua))
        assert r.status_code == 403

    def test_delete_missing_404(self, ua):
        r = requests.delete(f"{API}/comments/nonexistent-id", headers=h(ua))
        assert r.status_code == 404

    def test_delete_own_and_verify(self, listing, ua):
        cid = TestListingComments.c_ua["id"]
        r = requests.delete(f"{API}/comments/{cid}", headers=h(ua))
        assert r.status_code == 200
        # verify gone
        r2 = requests.get(f"{API}/listings/{listing['id']}/comments")
        ids = [c["id"] for c in r2.json()]
        assert cid not in ids


# ---------- Comments: requests ----------
class TestRequestComments:
    def test_post_and_read(self, req_obj, ua):
        r = requests.post(f"{API}/requests/{req_obj['id']}/comments",
                          headers=h(ua), json={"text": "count me in"})
        assert r.status_code == 200, r.text
        cid = r.json()["id"]
        r2 = requests.get(f"{API}/requests/{req_obj['id']}/comments")
        assert r2.status_code == 200
        assert any(c["id"] == cid for c in r2.json())

    def test_post_on_nonexistent_req_404(self, ua):
        r = requests.post(f"{API}/requests/no-such/comments",
                          headers=h(ua), json={"text": "hi"})
        assert r.status_code == 404


# ---------- Avatar upload flow ----------
_JPEG = bytes.fromhex(
    "ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707"
    "07090908080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c"
    "1c2837292c30313434341f27393d38323c2e333432ffc0000b0801000101011100ffc4"
    "001f0000010501010101010100000000000000000102030405060708090a0bffc400b5"
    "10000201030302040305050404000001007d01020300041105122131410613516107"
    "227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffda0008010100003f00fbffd9"
)


class TestAvatar:
    def test_upload_patch_and_leaderboard(self, ua):
        # Upload
        files = {"file": ("avatar.jpg", io.BytesIO(_JPEG), "image/jpeg")}
        r = requests.post(f"{API}/upload", headers=h(ua), files=files)
        if r.status_code == 503:
            pytest.skip("Object storage unavailable")
        assert r.status_code == 200, r.text
        path = r.json()["path"]
        assert path

        # PATCH avatar_url
        r2 = requests.patch(f"{API}/auth/me", headers=h(ua), json={"avatar_url": path})
        assert r2.status_code == 200
        assert r2.json()["avatar_url"] == path

        # GET /auth/me verifies persistence
        r3 = requests.get(f"{API}/auth/me", headers=h(ua))
        assert r3.status_code == 200
        assert r3.json()["avatar_url"] == path

        # Create a native listing to ensure ua appears on leaderboard this month
        requests.post(f"{API}/listings", headers=h(ua), json={
            "kind": "donate", "seed_type": "vegetable",
            "seed_name": "TEST_AvatarNative", "is_native": True
        })

        # Leaderboard should include user avatar_url
        r4 = requests.get(f"{API}/leaderboard")
        assert r4.status_code == 200
        leaders = r4.json().get("leaders", [])
        row = next((x for x in leaders if x["user_id"] == ua["user"]["id"]), None)
        assert row is not None, "user not on leaderboard"
        assert row.get("user", {}).get("avatar_url") == path

    def test_no_avatar_user_has_empty_string(self, ub):
        r = requests.get(f"{API}/auth/me", headers=h(ub))
        assert r.status_code == 200
        # avatar_url is empty string default
        assert r.json().get("avatar_url", "") == ""
