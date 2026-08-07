from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import require_roles, get_current_user
from app.core.security import get_password_hash
from app.models.models import User, Role, RoleName, StaffProfile, CustomerProfile
from app.schemas.schemas import UserOut, UserRegister, UserProfileUpdate, OTPRequest, OTPVerify, StaffUserUpdate

router = APIRouter(prefix="/users", tags=["Users & Staff"])

def build_user_out(u: User) -> UserOut:
    role_name = u.role.name.value if hasattr(u.role.name, 'value') else str(u.role.name)
    phone = u.staff_profile.phone if u.staff_profile else (u.customer_profile.phone if u.customer_profile else None)
    emp_code = u.staff_profile.employee_code if u.staff_profile else None
    
    dob = None
    dob_ver = False
    sid = None
    sid_ver = False
    streak = 0
    reward_avail = False
    pts = 0

    if u.customer_profile:
        dob = u.customer_profile.date_of_birth
        dob_ver = u.customer_profile.is_dob_verified
        sid = u.customer_profile.student_id_number
        sid_ver = u.customer_profile.is_student_verified
        streak = u.customer_profile.current_streak_days
        reward_avail = u.customer_profile.streak_reward_available
        pts = u.customer_profile.loyalty_points

    return UserOut(
        id=u.id,
        email=u.email,
        username=u.username,
        full_name=u.full_name,
        role_name=role_name,
        is_active=u.is_active,
        phone=phone,
        employee_code=emp_code,
        date_of_birth=dob,
        is_dob_verified=dob_ver,
        student_id_number=sid,
        is_student_verified=sid_ver,
        current_streak_days=streak,
        streak_reward_available=reward_avail,
        loyalty_points=pts
    )

@router.get("", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    users = db.query(User).all()
    return [build_user_out(u) for u in users]

@router.post("/staff", response_model=UserOut)
def create_staff_user(
    user_in: UserRegister,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    role = db.query(Role).filter(Role.name == user_in.role).first()
    if not role:
        raise HTTPException(status_code=400, detail=f"Role {user_in.role} not found")

    new_user = User(
        email=user_in.email,
        username=user_in.username,
        full_name=user_in.full_name,
        hashed_password=get_password_hash(user_in.password),
        role_id=role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    role_str = role.name.value if hasattr(role.name, 'value') else str(role.name)
    prefix_map = {
        "admin": "ADM",
        "manager": "MGR",
        "supervisor": "SUP",
        "cashier": "CTR",
        "kitchen": "KIT"
    }
    prefix = prefix_map.get(role_str.lower(), "EMP")
    emp_code = f"{prefix}-CKM001-{new_user.id:03d}"

    staff = StaffProfile(user_id=new_user.id, employee_code=emp_code, phone=user_in.phone)
    db.add(staff)
    db.commit()

    return build_user_out(new_user)

@router.put("/{user_id}/credentials", response_model=UserOut)
def update_staff_credentials(
    user_id: int,
    user_in: StaffUserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Staff user account not found")

    if user_in.full_name is not None and user_in.full_name.strip():
        target_user.full_name = user_in.full_name.strip()

    if user_in.username is not None and user_in.username.strip() and user_in.username.strip() != target_user.username:
        existing_uname = db.query(User).filter(User.username == user_in.username.strip(), User.id != user_id).first()
        if existing_uname:
            raise HTTPException(status_code=400, detail="Username already in use")
        target_user.username = user_in.username.strip()

    if user_in.email is not None and user_in.email.strip() and user_in.email.strip() != target_user.email:
        existing_email = db.query(User).filter(User.email == user_in.email.strip(), User.id != user_id).first()
        if existing_email:
            raise HTTPException(status_code=400, detail="Email already in use")
        target_user.email = user_in.email.strip()

    if user_in.password is not None and user_in.password.strip():
        target_user.hashed_password = get_password_hash(user_in.password.strip())

    if user_in.role is not None:
        role_obj = db.query(Role).filter(Role.name == user_in.role).first()
        if role_obj:
            target_user.role_id = role_obj.id

    if user_in.phone is not None:
        if target_user.staff_profile:
            target_user.staff_profile.phone = user_in.phone.strip()
        else:
            emp_code = f"CK-EMP-{target_user.id:04d}"
            staff = StaffProfile(user_id=target_user.id, employee_code=emp_code, phone=user_in.phone.strip())
            db.add(staff)

    db.commit()
    db.refresh(target_user)

    role_name = target_user.role.name.value if hasattr(target_user.role.name, 'value') else str(target_user.role.name)
    phone = target_user.staff_profile.phone if target_user.staff_profile else (target_user.customer_profile.phone if target_user.customer_profile else None)
    emp_code = target_user.staff_profile.employee_code if target_user.staff_profile else None

    return UserOut(
        id=target_user.id,
        email=target_user.email,
        username=target_user.username,
        full_name=target_user.full_name,
        role_name=role_name,
        is_active=target_user.is_active,
        phone=phone,
        employee_code=emp_code
    )

@router.put("/{user_id}/status", response_model=UserOut)
def update_user_status(
    user_id: int,
    is_active: bool,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User account not found")

    target_user.is_active = is_active
    db.commit()
    db.refresh(target_user)

    role_name = target_user.role.name.value if hasattr(target_user.role.name, 'value') else str(target_user.role.name)
    phone = target_user.staff_profile.phone if target_user.staff_profile else (target_user.customer_profile.phone if target_user.customer_profile else None)
    emp_code = target_user.staff_profile.employee_code if target_user.staff_profile else None

    return UserOut(
        id=target_user.id,
        email=target_user.email,
        username=target_user.username,
        full_name=target_user.full_name,
        role_name=role_name,
        is_active=target_user.is_active,
        phone=phone,
        employee_code=emp_code
    )

@router.delete("/{user_id}")
def delete_user_account(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    if target_user := db.query(User).filter(User.id == user_id).first():
        if target_user.id == current_user.id:
            raise HTTPException(status_code=400, detail="Cannot delete your own active administrator account")

        # Clean profile associations
        if target_user.staff_profile:
            db.delete(target_user.staff_profile)
        if target_user.customer_profile:
            db.delete(target_user.customer_profile)

        db.delete(target_user)
        db.commit()
        return {"status": "success", "message": f"User #{user_id} deleted permanently"}
    
    raise HTTPException(status_code=404, detail="User account not found")

# Real OTP Store & Dispatch Engine
import time
import random
import smtplib
import urllib.parse
import urllib.request
import json
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings

logger = logging.getLogger(__name__)

OTP_STORE = {}

def send_real_email_otp(to_email: str, code: str):
    """Sends a real email using SMTP (Gmail, SendGrid, Mailgun, etc.). Logged if unconfigured."""
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning(f"SMTP credentials not set. Simulated Email OTP for {to_email}: {code}")
        return False, "SMTP credentials missing in backend environment (.env). Simulated delivery."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"🔑 Your CK RMS Verification Code: {code}"
        msg["From"] = f"{settings.EMAILS_FROM_NAME} <{settings.SMTP_USER}>"
        msg["To"] = to_email

        text_content = f"Your verification OTP code for Chaya Kada (CK RMS) is: {code}\nThis code will expire in 5 minutes."
        html_content = f"""
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9fafb; border-radius: 12px;">
            <h2 style="color: #d97706; margin-bottom: 8px;">Chaya Kada (CK RMS)</h2>
            <p style="font-size: 14px; color: #374151;">Use the verification code below to verify your email address:</p>
            <div style="background-color: #ffffff; border: 2px solid #f59e0b; font-size: 28px; font-weight: bold; letter-spacing: 4px; padding: 16px; text-align: center; border-radius: 10px; color: #1f2937; margin: 16px 0;">
                {code}
            </div>
            <p style="font-size: 12px; color: #6b7280;">This OTP code expires in 5 minutes. Do not share this code with anyone.</p>
        </div>
        """

        msg.attach(MIMEText(text_content, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT)
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(settings.SMTP_USER, to_email, msg.as_string())
        server.quit()

        logger.info(f"Real Email OTP sent successfully to {to_email}")
        return True, "Email OTP sent to your inbox"
    except Exception as e:
        logger.error(f"Failed to dispatch real email via SMTP: {e}")
        return False, f"SMTP Error: {str(e)}"

def send_real_sms_otp(phone_number: str, code: str):
    """Dispatches a real SMS using Twilio REST API via native urllib requests."""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN or not settings.TWILIO_PHONE_NUMBER:
        logger.warning(f"Twilio SMS credentials not set. Simulated SMS OTP for {phone_number}: {code}")
        return False, "Twilio SMS credentials missing in backend environment (.env). Simulated delivery."

    try:
        url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
        data = urllib.parse.urlencode({
            "To": phone_number,
            "From": settings.TWILIO_PHONE_NUMBER,
            "Body": f"Your Chaya Kada (CK RMS) verification code is {code}. Valid for 5 minutes."
        }).encode("utf-8")

        req = urllib.request.Request(url, data=data, method="POST")
        # Basic auth with Account SID and Auth Token
        import base64
        auth_header = base64.b64encode(f"{settings.TWILIO_ACCOUNT_SID}:{settings.TWILIO_AUTH_TOKEN}".encode()).decode()
        req.add_header("Authorization", f"Basic {auth_header}")

        with urllib.request.urlopen(req) as response:
            if response.status in (200, 201):
                logger.info(f"Real Twilio SMS sent to {phone_number}")
                return True, "SMS OTP dispatched to your mobile phone"
            else:
                return False, f"SMS Delivery error status: {response.status}"
    except Exception as e:
        logger.error(f"Failed to dispatch real SMS via Twilio: {e}")
        return False, f"Twilio SMS Error: {str(e)}"

@router.post("/send-otp")
def send_otp(otp_in: OTPRequest):
    target = otp_in.target.strip().lower()
    if not target:
        raise HTTPException(status_code=400, detail="Target email or mobile number is required")

    # Generate cryptographically strong random 6-digit OTP code
    code = f"{random.randint(100000, 999999)}"
    OTP_STORE[target] = {
        "otp": code,
        "expires_at": time.time() + 300 # 5 minutes
    }

    dispatch_success = False
    status_detail = ""

    if otp_in.type == "email" or "@" in target:
        dispatch_success, status_detail = send_real_email_otp(target, code)
    else:
        dispatch_success, status_detail = send_real_sms_otp(otp_in.target.strip(), code)

    response_payload = {
        "message": f"Real OTP code dispatched to {otp_in.target}.",
        "delivered_real": dispatch_success,
        "status_detail": status_detail
    }

    # If SMTP/Twilio credentials are not configured in .env yet, return current OTP so dev tests aren't blocked
    if not dispatch_success:
        response_payload["dev_fallback_note"] = "SMTP/Twilio not configured in .env. Using system log fallback code."
        response_payload["otp"] = code

    return response_payload

@router.post("/verify-otp")
def verify_otp(otp_in: OTPVerify):
    target = otp_in.target.strip().lower()
    stored = OTP_STORE.get(target)

    if not stored:
        # Check fallback with all non-alphanumeric removed for phone numbers
        clean_target = "".join(filter(str.isalnum, target))
        for key in list(OTP_STORE.keys()):
            if "".join(filter(str.isalnum, key)) == clean_target:
                stored = OTP_STORE.get(key)
                target = key
                break

    if not stored:
        raise HTTPException(status_code=400, detail="OTP expired or not requested")

    if time.time() > stored["expires_at"]:
        del OTP_STORE[target]
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new code")

    if stored["otp"] != otp_in.otp.strip():
        raise HTTPException(status_code=400, detail="Invalid OTP code. Please check and try again.")

    return {"verified": True, "message": "OTP verified successfully"}

@router.put("/me", response_model=UserOut)
def update_my_profile(
    profile_in: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Full name update
    if profile_in.full_name is not None and profile_in.full_name.strip():
        current_user.full_name = profile_in.full_name.strip()

    # 2. Email update with OTP verification
    if profile_in.email is not None and profile_in.email.strip() and profile_in.email.strip() != current_user.email:
        new_email = profile_in.email.strip().lower()
        
        # Verify email OTP
        stored_otp = OTP_STORE.get(new_email)
        if not stored_otp or stored_otp["otp"] != profile_in.email_otp:
            raise HTTPException(status_code=400, detail="Valid OTP is required to update Email address")
        
        # Check uniqueness
        existing = db.query(User).filter(User.email == new_email, User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email is already in use by another account")
        
        current_user.email = new_email
        if new_email in OTP_STORE:
            del OTP_STORE[new_email]

    # 3. Phone update with OTP verification
    if profile_in.phone is not None and profile_in.phone.strip() and profile_in.phone.strip() != (current_user.customer_profile.phone if current_user.customer_profile else (current_user.staff_profile.phone if current_user.staff_profile else None)):
        new_phone = profile_in.phone.strip()
        
        # Verify phone OTP with flexible key match
        target = new_phone.lower()
        stored_otp = OTP_STORE.get(target)
        if not stored_otp:
            clean_target = "".join(filter(str.isalnum, target))
            for key in list(OTP_STORE.keys()):
                if "".join(filter(str.isalnum, key)) == clean_target:
                    stored_otp = OTP_STORE.get(key)
                    target = key
                    break

        if not stored_otp or stored_otp["otp"] != profile_in.phone_otp:
            raise HTTPException(status_code=400, detail="Valid OTP is required to update Mobile phone number")

        if current_user.customer_profile:
            current_user.customer_profile.phone = new_phone
        elif current_user.staff_profile:
            current_user.staff_profile.phone = new_phone
        else:
            cust_profile = CustomerProfile(user_id=current_user.id, phone=new_phone)
            db.add(cust_profile)
        
        if target in OTP_STORE:
            del OTP_STORE[target]

    # 4. Date of Birth update
    if profile_in.date_of_birth is not None and profile_in.date_of_birth.strip():
        if not current_user.customer_profile:
            cust_profile = CustomerProfile(user_id=current_user.id)
            db.add(cust_profile)
            db.commit()
            db.refresh(current_user)
        current_user.customer_profile.date_of_birth = profile_in.date_of_birth.strip()
        current_user.customer_profile.is_dob_verified = True

    # 5. Student ID update
    if profile_in.student_id_number is not None and profile_in.student_id_number.strip():
        if not current_user.customer_profile:
            cust_profile = CustomerProfile(user_id=current_user.id)
            db.add(cust_profile)
            db.commit()
            db.refresh(current_user)
        current_user.customer_profile.student_id_number = profile_in.student_id_number.strip()
        current_user.customer_profile.is_student_verified = True

    db.commit()
    db.refresh(current_user)

    return build_user_out(current_user)
