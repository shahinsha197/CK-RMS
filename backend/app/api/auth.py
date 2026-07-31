from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.core.deps import get_current_user
from app.models.models import User, Role, RoleName, CustomerProfile, StaffProfile
from app.schemas.schemas import UserLogin, UserRegister, Token, UserOut

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/register", response_model=UserOut)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    # Check existing email
    existing_user = db.query(User).filter(User.email == user_in.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Check existing username
    existing_username = db.query(User).filter(User.username == user_in.username).first()
    if existing_username:
        raise HTTPException(status_code=400, detail="Username already taken")

    # Get role
    role = db.query(Role).filter(Role.name == user_in.role).first()
    if not role:
        role = db.query(Role).filter(Role.name == RoleName.CUSTOMER).first()
    if not role:
        role = Role(name=user_in.role, description="Default Role")
        db.add(role)
        db.commit()
        db.refresh(role)

    hashed_pw = get_password_hash(user_in.password)
    new_user = User(
        email=user_in.email,
        username=user_in.username,
        full_name=user_in.full_name,
        hashed_password=hashed_pw,
        role_id=role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    is_customer = (user_in.role == RoleName.CUSTOMER or str(user_in.role).lower() == 'customer')
    if is_customer:
        cust_profile = CustomerProfile(user_id=new_user.id, phone=user_in.phone)
        db.add(cust_profile)
    else:
        emp_code = f"CK-EMP-{new_user.id:04d}"
        staff_profile = StaffProfile(user_id=new_user.id, employee_code=emp_code, phone=user_in.phone)
        db.add(staff_profile)
    db.commit()

    role_str = role.name.value if hasattr(role.name, 'value') else str(role.name)

    return UserOut(
        id=new_user.id,
        email=new_user.email,
        username=new_user.username,
        full_name=new_user.full_name,
        role_name=role_str,
        is_active=new_user.is_active,
        phone=user_in.phone
    )

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    try:
        user = db.query(User).filter(User.email == login_data.email).first()
        if not user:
            user = db.query(User).filter(User.username == login_data.email).first()
        
        if not user or not verify_password(login_data.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email/username or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.is_active:
            raise HTTPException(status_code=400, detail="Account is disabled")

        role_name = user.role.name.value if (user.role and hasattr(user.role.name, 'value')) else (str(user.role.name) if user.role else "customer")
        access_token = create_access_token(subject=user.id, roles=[role_name])
        
        user_out = UserOut(
            id=user.id,
            email=user.email,
            username=user.username,
            full_name=user.full_name,
            role_name=role_name,
            is_active=user.is_active,
            phone=user.customer_profile.phone if user.customer_profile else (user.staff_profile.phone if user.staff_profile else None)
        )

        return Token(access_token=access_token, token_type="bearer", user=user_out)
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Login Error: {str(e)}")


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    role_name = current_user.role.name.value if (current_user.role and hasattr(current_user.role.name, 'value')) else (str(current_user.role.name) if current_user.role else "customer")
    phone = current_user.customer_profile.phone if current_user.customer_profile else (current_user.staff_profile.phone if current_user.staff_profile else None)
    emp_code = current_user.staff_profile.employee_code if current_user.staff_profile else None

    return UserOut(
        id=current_user.id,
        email=current_user.email,
        username=current_user.username,
        full_name=current_user.full_name,
        role_name=role_name,
        is_active=current_user.is_active,
        phone=phone,
        employee_code=emp_code
    )
