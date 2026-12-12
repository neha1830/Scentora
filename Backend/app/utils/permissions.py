"""Admin permission helpers."""

ALL_ADMIN_PERMISSIONS = ("dashboard", "products", "categories", "users", "orders")


def user_has_admin_access(user) -> bool:
    if user.is_admin:
        return True
    perms = user.admin_permissions or []
    return bool(perms)


def user_has_permission(user, permission: str) -> bool:
    if user.is_admin:
        return True
    return permission in (user.admin_permissions or [])


def normalize_permissions(raw) -> list[str]:
    if not raw:
        return []
    if not isinstance(raw, list):
        return []
    return [p for p in raw if p in ALL_ADMIN_PERMISSIONS]
