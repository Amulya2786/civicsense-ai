"""
database_connect.py — Supabase Test Utility
============================================
Tests ALL Supabase operations: Auth, Profiles, Issues, Images, Status History,
Storage, and Admin operations.

Uses the service_role key from .env (bypasses RLS for full access).

Usage:
    from database_connect import db
    # Then call any function, e.g.:
    db.get_all_issues()
"""

import os
from dotenv import load_dotenv
from supabase import create_client, Client

# Load .env from the backend directory
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")  # service_role key

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set in .env")

# Create Supabase client (service_role key = full access, bypasses RLS)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

BUCKET_NAME = "civic_issue"


class SupabaseDB:
    """All Supabase operations for testing."""

    def __init__(self):
        self.client = supabase

    # ══════════════════════════════════════════════════════════════════
    # AUTH OPERATIONS
    # ══════════════════════════════════════════════════════════════════

    def sign_up(self, email: str, password: str, full_name: str = "") -> dict:
        """Register a new user via Supabase Auth."""
        try:
            resp = self.client.auth.sign_up({
                "email": email,
                "password": password,
                "options": {
                    "data": {"full_name": full_name}
                }
            })
            return {
                "success": True,
                "user_id": resp.user.id if resp.user else None,
                "email": resp.user.email if resp.user else None,
                "message": "User created. Check email for confirmation if enabled.",
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def sign_in(self, email: str, password: str) -> dict:
        """Sign in a user and get access token."""
        try:
            resp = self.client.auth.sign_in_with_password({
                "email": email,
                "password": password,
            })
            return {
                "success": True,
                "user_id": resp.user.id if resp.user else None,
                "email": resp.user.email if resp.user else None,
                "access_token": resp.session.access_token if resp.session else None,
                "refresh_token": resp.session.refresh_token if resp.session else None,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_user_by_token(self, access_token: str) -> dict:
        """Get user info from an access token."""
        try:
            resp = self.client.auth.get_user(access_token)
            return {
                "success": True,
                "user_id": resp.user.id if resp.user else None,
                "email": resp.user.email if resp.user else None,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def list_all_auth_users(self) -> dict:
        """List all users from Supabase Auth (admin/service_role only)."""
        try:
            resp = self.client.auth.admin.list_users()
            users = []
            for u in resp:
                users.append({
                    "id": u.id,
                    "email": u.email,
                    "created_at": str(u.created_at) if u.created_at else None,
                })
            return {"success": True, "count": len(users), "users": users}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def delete_auth_user(self, user_id: str) -> dict:
        """Delete a user from Supabase Auth (admin/service_role only)."""
        try:
            self.client.auth.admin.delete_user(user_id)
            return {"success": True, "message": f"User {user_id} deleted"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ══════════════════════════════════════════════════════════════════
    # PROFILES TABLE
    # ══════════════════════════════════════════════════════════════════

    def get_profile(self, user_id: str) -> dict:
        """Get a single profile by user ID."""
        try:
            resp = (
                self.client.table("profiles")
                .select("*")
                .eq("id", user_id)
                .single()
                .execute()
            )
            return {"success": True, "profile": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_all_profiles(self) -> dict:
        """Get all profiles (uses service_role, bypasses RLS)."""
        try:
            resp = (
                self.client.table("profiles")
                .select("*")
                .order("created_at", desc=True)
                .execute()
            )
            return {"success": True, "count": len(resp.data), "profiles": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def update_profile(self, user_id: str, data: dict) -> dict:
        """
        Update a profile. 
        data can include: full_name, phone, avatar_url
        NOTE: role cannot be changed via this (blocked by trigger).
        """
        try:
            # Filter out role to be safe
            safe_data = {k: v for k, v in data.items() if k != "role"}
            resp = (
                self.client.table("profiles")
                .update(safe_data)
                .eq("id", user_id)
                .execute()
            )
            return {"success": True, "profile": resp.data[0] if resp.data else None}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_all_admins(self) -> dict:
        """Get all users with role='admin'."""
        try:
            resp = (
                self.client.table("profiles")
                .select("id, email, full_name, role, created_at")
                .eq("role", "admin")
                .execute()
            )
            return {"success": True, "count": len(resp.data), "admins": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def promote_to_admin(self, email: str) -> dict:
        """Promote a user to admin by email (service_role only)."""
        try:
            resp = (
                self.client.table("profiles")
                .update({"role": "admin"})
                .eq("email", email)
                .execute()
            )
            if resp.data:
                return {"success": True, "message": f"'{email}' promoted to admin", "profile": resp.data[0]}
            return {"success": False, "error": f"No profile found for '{email}'"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def demote_to_user(self, email: str) -> dict:
        """Demote an admin back to user by email (service_role only)."""
        try:
            resp = (
                self.client.table("profiles")
                .update({"role": "user"})
                .eq("email", email)
                .execute()
            )
            if resp.data:
                return {"success": True, "message": f"'{email}' demoted to user", "profile": resp.data[0]}
            return {"success": False, "error": f"No profile found for '{email}'"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ══════════════════════════════════════════════════════════════════
    # ISSUES TABLE
    # ══════════════════════════════════════════════════════════════════

    def create_issue(
        self,
        user_id: str,
        location: str,
        latitude: float,
        longitude: float,
        category: str,
        confidence: float = 0.0,
        image_url: str = "",
        description: str = "",
    ) -> dict:
        """Insert a new issue into the issues table."""
        try:
            row = {
                "user_id": user_id,
                "image_url": image_url,
                "location": location,
                "latitude": latitude,
                "longitude": longitude,
                "category": category,
                "confidence": confidence,
                "description": description,
                "status": "Reported",
            }
            resp = self.client.table("issues").insert(row).execute()
            if resp.data:
                return {"success": True, "issue": resp.data[0]}
            return {"success": False, "error": "Insert returned no data"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_issue(self, issue_id: str) -> dict:
        """Get a single issue by UUID."""
        try:
            resp = (
                self.client.table("issues")
                .select("*")
                .eq("id", issue_id)
                .single()
                .execute()
            )
            return {"success": True, "issue": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_user_issues(self, user_id: str) -> dict:
        """Get all issues for a specific user."""
        try:
            resp = (
                self.client.table("issues")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .execute()
            )
            return {"success": True, "count": len(resp.data), "issues": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_all_issues(self, status: str = None, category: str = None) -> dict:
        """Get all issues with optional filters."""
        try:
            query = (
                self.client.table("issues")
                .select("*")
                .order("created_at", desc=True)
            )
            if status:
                query = query.eq("status", status)
            if category:
                query = query.eq("category", category)

            resp = query.execute()
            return {"success": True, "count": len(resp.data), "issues": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def update_issue_status(self, issue_id: str, new_status: str, admin_remarks: str = "") -> dict:
        """
        Update issue status (admin action).
        Valid statuses: Accepted, Resolving, Resolved, Rejected
        """
        valid = {"Accepted", "Resolving", "Resolved", "Rejected"}
        if new_status not in valid:
            return {"success": False, "error": f"Invalid status. Must be one of: {valid}"}
        try:
            update_data = {"status": new_status}
            if admin_remarks:
                update_data["admin_remarks"] = admin_remarks
            resp = (
                self.client.table("issues")
                .update(update_data)
                .eq("id", issue_id)
                .execute()
            )
            if resp.data:
                return {"success": True, "issue": resp.data[0]}
            return {"success": False, "error": "Issue not found or no update"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def update_issue_details(self, issue_id: str, data: dict) -> dict:
        """
        Update issue fields like description, location, etc.
        data can include: description, location, latitude, longitude, category
        """
        try:
            # Only allow safe fields
            allowed = {"description", "location", "latitude", "longitude", "category", "image_url"}
            safe_data = {k: v for k, v in data.items() if k in allowed}
            resp = (
                self.client.table("issues")
                .update(safe_data)
                .eq("id", issue_id)
                .execute()
            )
            if resp.data:
                return {"success": True, "issue": resp.data[0]}
            return {"success": False, "error": "Issue not found"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def delete_issue(self, issue_id: str) -> dict:
        """Delete an issue by UUID."""
        try:
            resp = (
                self.client.table("issues")
                .delete()
                .eq("id", issue_id)
                .execute()
            )
            return {"success": True, "message": f"Issue {issue_id} deleted", "data": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_issue_stats(self) -> dict:
        """Get aggregate stats: total, by status, by category."""
        try:
            resp = (
                self.client.table("issues")
                .select("id, status, category")
                .execute()
            )
            all_issues = resp.data or []

            total = len(all_issues)
            by_status = {}
            by_category = {}

            for issue in all_issues:
                # Count by status
                st = issue.get("status", "Unknown")
                by_status[st] = by_status.get(st, 0) + 1
                # Count by category
                cat = issue.get("category", "Unknown")
                by_category[cat] = by_category.get(cat, 0) + 1

            pending = sum(
                1 for i in all_issues
                if i["status"] in ("Reported", "Accepted", "Resolving")
            )
            resolved = sum(1 for i in all_issues if i["status"] == "Resolved")
            rejected = sum(1 for i in all_issues if i["status"] == "Rejected")

            return {
                "success": True,
                "stats": {
                    "total": total,
                    "pending": pending,
                    "resolved": resolved,
                    "rejected": rejected,
                    "by_status": by_status,
                    "by_category": by_category,
                },
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ══════════════════════════════════════════════════════════════════
    # ISSUE IMAGES TABLE
    # ══════════════════════════════════════════════════════════════════

    def add_issue_image(self, issue_id: str, image_url: str, caption: str = "") -> dict:
        """Attach an additional image to an issue."""
        try:
            row = {
                "issue_id": issue_id,
                "image_url": image_url,
                "caption": caption,
            }
            resp = self.client.table("issue_images").insert(row).execute()
            if resp.data:
                return {"success": True, "image": resp.data[0]}
            return {"success": False, "error": "Insert returned no data"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_issue_images(self, issue_id: str) -> dict:
        """Get all images attached to an issue."""
        try:
            resp = (
                self.client.table("issue_images")
                .select("*")
                .eq("issue_id", issue_id)
                .order("uploaded_at", desc=True)
                .execute()
            )
            return {"success": True, "count": len(resp.data), "images": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def delete_issue_image(self, image_id: str) -> dict:
        """Delete an issue image record by its UUID."""
        try:
            resp = (
                self.client.table("issue_images")
                .delete()
                .eq("id", image_id)
                .execute()
            )
            return {"success": True, "message": f"Image {image_id} deleted"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ══════════════════════════════════════════════════════════════════
    # ISSUE STATUS HISTORY TABLE (audit trail)
    # ══════════════════════════════════════════════════════════════════

    def get_issue_history(self, issue_id: str) -> dict:
        """Get the full status change history for an issue."""
        try:
            resp = (
                self.client.table("issue_status_history")
                .select("*")
                .eq("issue_id", issue_id)
                .order("changed_at", desc=True)
                .execute()
            )
            return {"success": True, "count": len(resp.data), "history": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_all_status_history(self) -> dict:
        """Get the entire status history (all issues)."""
        try:
            resp = (
                self.client.table("issue_status_history")
                .select("*")
                .order("changed_at", desc=True)
                .limit(100)
                .execute()
            )
            return {"success": True, "count": len(resp.data), "history": resp.data}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ══════════════════════════════════════════════════════════════════
    # STORAGE (issue-images bucket)
    # ══════════════════════════════════════════════════════════════════

    def upload_image_to_storage(self, file_path: str, storage_path: str = None) -> dict:
        """
        Upload a local file to the issue-images bucket.
        If storage_path is not given, generates one from the filename.
        """
        try:
            import uuid as _uuid
            filename = os.path.basename(file_path)
            ext = os.path.splitext(filename)[1] or ".jpg"
            if not storage_path:
                storage_path = f"uploads/{_uuid.uuid4().hex}{ext}"

            with open(file_path, "rb") as f:
                file_data = f.read()

            self.client.storage.from_(BUCKET_NAME).upload(
                path=storage_path,
                file=file_data,
                file_options={"content-type": f"image/{ext.lstrip('.')}"},
            )

            public_url = f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET_NAME}/{storage_path}"

            return {
                "success": True,
                "storage_path": storage_path,
                "public_url": public_url,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_public_url(self, storage_path: str) -> dict:
        """Get the public URL for a file in storage."""
        try:
            url = f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET_NAME}/{storage_path}"
            return {"success": True, "public_url": url}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def list_storage_files(self, folder: str = "uploads") -> dict:
        """List all files in a storage folder."""
        try:
            resp = self.client.storage.from_(BUCKET_NAME).list(folder)
            files = []
            for f in resp:
                files.append({
                    "name": f.get("name", ""),
                    "id": f.get("id", ""),
                    "size": f.get("metadata", {}).get("size", 0) if f.get("metadata") else 0,
                    "created_at": f.get("created_at", ""),
                })
            return {"success": True, "count": len(files), "files": files}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def delete_storage_file(self, storage_path: str) -> dict:
        """Delete a file from storage."""
        try:
            self.client.storage.from_(BUCKET_NAME).remove([storage_path])
            return {"success": True, "message": f"Deleted {storage_path}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ══════════════════════════════════════════════════════════════════
    # COMBINED / ADVANCED QUERIES
    # ══════════════════════════════════════════════════════════════════

    def get_issue_with_images(self, issue_id: str) -> dict:
        """Get an issue along with all its attached images."""
        try:
            issue_resp = (
                self.client.table("issues")
                .select("*")
                .eq("id", issue_id)
                .single()
                .execute()
            )
            images_resp = (
                self.client.table("issue_images")
                .select("*")
                .eq("issue_id", issue_id)
                .execute()
            )
            return {
                "success": True,
                "issue": issue_resp.data,
                "images": images_resp.data,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_issue_with_history(self, issue_id: str) -> dict:
        """Get an issue along with its full status change history."""
        try:
            issue_resp = (
                self.client.table("issues")
                .select("*")
                .eq("id", issue_id)
                .single()
                .execute()
            )
            history_resp = (
                self.client.table("issue_status_history")
                .select("*")
                .eq("issue_id", issue_id)
                .order("changed_at", desc=True)
                .execute()
            )
            return {
                "success": True,
                "issue": issue_resp.data,
                "history": history_resp.data,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_full_issue_details(self, issue_id: str) -> dict:
        """Get an issue with images AND status history — the complete picture."""
        try:
            issue_resp = (
                self.client.table("issues")
                .select("*")
                .eq("id", issue_id)
                .single()
                .execute()
            )
            images_resp = (
                self.client.table("issue_images")
                .select("*")
                .eq("issue_id", issue_id)
                .execute()
            )
            history_resp = (
                self.client.table("issue_status_history")
                .select("*")
                .eq("issue_id", issue_id)
                .order("changed_at", desc=True)
                .execute()
            )
            return {
                "success": True,
                "issue": issue_resp.data,
                "images": images_resp.data,
                "history": history_resp.data,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_user_dashboard(self, user_id: str) -> dict:
        """
        Get everything for a user's dashboard:
        profile + all their issues + stats.
        """
        try:
            profile_resp = (
                self.client.table("profiles")
                .select("*")
                .eq("id", user_id)
                .single()
                .execute()
            )
            issues_resp = (
                self.client.table("issues")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .execute()
            )

            issues = issues_resp.data or []
            user_stats = {
                "total": len(issues),
                "reported": sum(1 for i in issues if i["status"] == "Reported"),
                "accepted": sum(1 for i in issues if i["status"] == "Accepted"),
                "resolving": sum(1 for i in issues if i["status"] == "Resolving"),
                "resolved": sum(1 for i in issues if i["status"] == "Resolved"),
                "rejected": sum(1 for i in issues if i["status"] == "Rejected"),
            }

            return {
                "success": True,
                "profile": profile_resp.data,
                "issues": issues,
                "user_stats": user_stats,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def test_connection(self) -> dict:
        """Quick health check — try to read the profiles table."""
        try:
            resp = (
                self.client.table("profiles")
                .select("id")
                .limit(1)
                .execute()
            )
            return {
                "success": True,
                "message": "Connected to Supabase successfully!",
                "supabase_url": SUPABASE_URL,
                "profiles_accessible": True,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}


# ── Singleton instance ────────────────────────────────────────────────
db = SupabaseDB()


# ══════════════════════════════════════════════════════════════════════
# STANDALONE TEST (run: python database_connect.py)
# ══════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    import json

    def pp(label, data):
        print(f"\n{'='*60}")
        print(f"  {label}")
        print(f"{'='*60}")
        print(json.dumps(data, indent=2, default=str))

    # 1. Test connection
    pp("CONNECTION TEST", db.test_connection())

    # 2. List all profiles
    pp("ALL PROFILES", db.get_all_profiles())

    # 3. List all admins
    pp("ALL ADMINS", db.get_all_admins())

    # 4. Get all issues
    pp("ALL ISSUES", db.get_all_issues())

    # 5. Get stats
    pp("ISSUE STATS", db.get_issue_stats())

    # 6. List storage files
    pp("STORAGE FILES", db.list_storage_files())

    # 7. List auth users
    pp("AUTH USERS", db.list_all_auth_users())

    # 8. All status history
    pp("STATUS HISTORY (last 100)", db.get_all_status_history())

    print("\n" + "=" * 60)
    print("  All tests complete!")
    print("=" * 60)
