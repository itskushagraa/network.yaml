from fastapi import HTTPException, status


class ItemNotFoundError(HTTPException):
    """Raised when item doesn't exist"""
    def __init__(self, detail: str):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=detail
        )


class InvalidItemError(HTTPException):
    """Raised when item data is invalid"""
    def __init__(self, detail: str):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail
        )