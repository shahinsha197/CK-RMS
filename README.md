# CK RMS (Chaya Kada Restaurant Management System)

**Version:** 2.0  
**Type:** Cloud Native Multi-Restaurant Management System  
**Architecture:** SaaS Platform  
**Platforms:** Android • iOS • Windows • macOS • Customer Website

---

# Vision

CK RMS is a modern cloud-native Restaurant Management System designed for restaurants, cafés and food businesses.

Unlike traditional POS software, CK RMS is built as a SaaS platform where multiple restaurants operate independently under a single platform while remaining completely isolated using a unique **Restaurant ID**.

---

# Core Principles

- Universal Customer App
- Universal Staff App
- Platform Admin Portal
- Universal Customer Website
- Restaurant Isolation using Restaurant ID
- Cloud Native
- Real-time Synchronization
- Modular Architecture
- Role Based Access Control
- Cross Platform Applications
- Session Based Dining
- Offline Ready (Future)

---

# System Architecture

```
                              CK RMS CLOUD

               FastAPI Backend + WebSocket + REST APIs

                        PostgreSQL Database

                                │

        ┌───────────────────────┼────────────────────────┐

        │                       │                        │

 Customer App              Staff App            Platform Admin

(Android/iOS/Windows)       (Flutter)             (Web Portal)

        │

 Customer Website
(Same APIs as Customer App)
```

There is **one backend**.

There is **one customer app**.

There is **one staff app**.

There is **one customer website**.

Restaurants are separated using **Restaurant IDs**, not separate apps or subdomains.

---

# Restaurant Architecture

Every restaurant receives

- Restaurant Name
- Restaurant ID
- Manager Account
- Menu
- Inventory
- Customers
- Orders
- Reports
- Settings
- QR Codes
- Table Tablets

Example

```
Restaurant

Chaya Kada Mysore

Restaurant ID

CKM001
```

Restaurant ID never changes.

Every business record is linked using

```
restaurant_id
```

---

# Applications

## 1. Customer App

Universal application.

Supports every restaurant.

### Features

- Login
- Register
- Restaurant Selection
- Dine In
- Takeaway
- Browse Menu
- Search Menu
- Categories
- Add To Cart
- Checkout
- Order Tracking
- Notifications
- Order History
- Profile
- Loyalty
- Rewards
- Birthday Offers
- Student Discounts

---

## 2. Customer Website

Exactly the same functionality as Customer App.

Uses same APIs.

Features

- Login
- Register
- Restaurant Selection
- Ordering
- Tracking
- Rewards
- Notifications

---

## 3. Staff App

Universal application.

Interface depends on logged in role.

Roles

- Counter
- Kitchen
- Supervisor
- Restaurant Manager

---

## 4. Platform Admin Portal

Accessible only by Platform Admin.

Functions

- Restaurant Creation
- Monitoring
- Analytics
- Health Monitoring
- Backup Management
- Platform Settings

---

# User Hierarchy

```
Platform Admin

        │

Restaurant Manager

        │

Restaurant Supervisor

      ├──────────────┐

Counter Staff   Kitchen Staff
```

---

# Platform Admin

Platform Admin controls the platform.

Can

- Create Restaurants
- Suspend Restaurants
- Activate Restaurants
- Monitor Performance
- Monitor Health
- Platform Analytics
- Database Monitoring
- Backups
- Platform Settings

Cannot

- Create Restaurant Staff
- Edit Restaurant Menu
- Edit Inventory
- Cancel Orders
- Modify Restaurant Data

---

# Restaurant Manager

Restaurant Owner / Manager.

Can access

- Counter
- Kitchen
- Inventory
- Reports
- Staff
- Customers
- Menu
- Restaurant Settings

Can

- Create Staff
- Delete Staff
- Assign Roles
- Edit Menu
- Edit Categories
- Restaurant Details
- Reports

---

# Restaurant Supervisor

Can do everything

Counter

+

Kitchen

Additional

- Inventory
- Live Stock
- Prepared Stock
- Wastage
- Sales Summary
- Sales History

Cannot

- Staff Management
- Menu Management
- Restaurant Settings

---

# Counter Staff

Can

- New Orders
- Edit Orders
- Payments
- Print Receipt
- Reprint Receipt
- Search Orders

Cannot

- Inventory
- Reports
- Staff
- Menu

---

# Kitchen Staff

Can

- View Orders
- Accept Orders
- Preparing
- Ready
- Completed

Cannot

- Payments
- Inventory
- Reports
- Menu

---

# Ordering Channels

CK RMS supports **5 ordering channels**

```
Customer

      │

────────────────────────────────────────────

Customer App

Customer Website

Table Tablet POS

Self Checkout Kiosk

Counter POS
```

---

# 1. Customer App

Eligible for

✅ Loyalty

✅ Birthday Offers

✅ Student Discount

✅ Rewards

---

# 2. Customer Website

Eligible for

✅ Loyalty

✅ Birthday Offers

✅ Student Discount

---

# 3. Table Tablet POS

Android tablet fixed on every table.

No QR required.

Restaurant and Table are automatically assigned.

### Session Workflow

```
Customer Sits

↓

Start Session

↓

Enter Name

↓

Enter Phone

↓

OTP Verification

↓

Session Created

↓

Browse Menu

↓

Order

↓

Kitchen

↓

Order Again

↓

Kitchen

↓

Bill Keeps Growing

↓

Request Bill

↓

Counter Payment

↓

Logout

↓

Tablet Reset
```

---

## Session

One dining session per table.

Example

```
Session

Restaurant

CKM001

Table

8

Customer

Rahul

Orders

Tea

Coffee

Puff

Brownie

Current Bill

₹465
```

Every order joins the same session.

One payment.

Session ends only after

- Payment
- Logout

or

Manager closes session.

---

# 4. Self Checkout Kiosk

Used for Takeaway.

Workflow

```
Start

↓

Login (Optional)

↓

Browse Menu

↓

Checkout

↓

Payment

↓

Kitchen

↓

Ready

↓

Pickup
```

---

# 5. Counter POS

Counter staff creates order.

Can be

Guest

or

Registered Customer

Workflow

```
New Order

↓

Guest

or

Registered Customer

↓

Order

↓

Payment

↓

Receipt
```

---

# Loyalty Eligibility

| Ordering Method | Loyalty | Birthday | Student | Order History |
|----------------|----------|-----------|----------|---------------|
| Customer App | ✅ | ✅ | ✅ | ✅ |
| Customer Website | ✅ | ✅ | ✅ | ✅ |
| Table Tablet | Claim Later | Claim Later | Claim Later | ✅ |
| Self Checkout | Claim Later | Claim Later | Claim Later | ✅ |
| Counter POS Guest | Claim Later | Claim Later | Claim Later | ❌ |
| Counter POS Logged In | ✅ | ✅ | ✅ | ✅ |

---

# Receipt Claim

If customer orders through

- Table Tablet
- Self Checkout
- Counter POS

they can claim rewards later.

Receipt contains

- Receipt QR
- Receipt Number
- Claim Code

Workflow

```
Receipt Paid

↓

Open CK App

↓

Scan Receipt QR

↓

Receipt Verified

↓

Points

↓

Rewards Applied
```

Rules

- Claim within 24 hours
- One claim per receipt
- Fully paid receipt only

---

# Order Workflow

```
Order Created

↓

Pending

(60 Seconds)

↓

Waiting For Kitchen

↓

Accepted

↓

Preparing

↓

Ready

↓

Completed

↓

Archived
```

---

# 60 Second Rule

Every order enters

Pending

for 60 seconds.

During this time

Customer can

- Cancel
- Modify Order

Kitchen can

- See order
- View countdown

Kitchen cannot

- Accept
- Prepare

After 60 seconds

Kitchen receives notification

Accept button becomes enabled.

---

# Kitchen Dashboard

```
Order #1025

Pending

00:28 Remaining

Accept

(Disabled)
```

After timer

```
Order #1025

Ready For Acceptance

Accept
```

---

# Inventory System

Two inventory systems.

---

## Live Preparation

Examples

- Tea
- Coffee
- Juice
- Milkshake
- Sandwich

Tracks

```
In Stock

Out Of Stock
```

No quantity.

---

## Prepared Stock

Examples

- Puff
- Samosa
- Brownie
- Cookies

Tracks

- Opening Stock
- Current Stock
- Sold
- Remaining
- Wastage
- Closing Stock

Automatically

Out Of Stock

when stock reaches zero.

---

# Menu Management

Restaurant Manager

Can manage

- Categories
- Items
- Variants
- Add-ons
- Images
- Tax
- Availability
- Preparation Time

---

# Notifications

Customer

- Accepted
- Preparing
- Ready
- Completed

Tablet

Popup

```
Your Order Is Ready
```

Future

- Push Notification
- WhatsApp
- SMS

---

# Loyalty Program

## CK Streak Rewards

### Rule

Spend **₹199 or more** in a single bill for **9 consecutive days**.

On the **10th order**, receive **₹199 OFF**.

No minimum order value is required on the reward order.

---

### Workflow

```
Day 1

₹199+

↓

Day 2

₹199+

↓

...

↓

Day 9

₹199+

↓

Reward Unlocked

↓

10th Order

₹199 OFF
```

---

### Rules

A day counts only if

- Customer account is linked
- Final paid bill ≥ ₹199
- Receipt claimed (if ordered as guest)

Only **one qualifying day** can be earned per calendar day.

Missing a day resets the streak.

Cancelled or refunded orders do not count.

---

### Reward Rules

- Flat ₹199 discount
- No minimum order
- Discount cannot exceed bill amount
- Valid for configurable period (default 30 days)

Examples

| Order | Discount | Pay |
|--------|----------|-----|
| ₹120 | ₹120 | ₹0 |
| ₹199 | ₹199 | ₹0 |
| ₹250 | ₹199 | ₹51 |
| ₹450 | ₹199 | ₹251 |

---

# Birthday Offer

Customer must

- Have CK Account
- Verified Birthday

Benefits

- Free Coffee
- Bill Discount equal to customer's age

Example

Age

25

↓

25% Discount

Manager can configure maximum allowed percentage.

---

# Student Discount

Requirements

- CK Account
- Verified Student ID

Benefit

- 10% Discount

---

# Reports

Restaurant Manager

- Daily Sales
- Weekly Sales
- Monthly Sales
- Revenue
- Taxes
- Payments
- Best Sellers
- Least Sellers
- Inventory
- Wastage

Supervisor

- Sales Summary
- Sales History
- Inventory Reports

Platform Admin

- Restaurant Performance
- Platform Health
- Analytics

---

# Database

Core

- Restaurants
- Users
- Roles
- Staff
- Customers

Menu

- Categories
- MenuItems
- Variants
- Addons

Orders

- Orders
- OrderItems
- Payments
- Sessions
- OrderStatusHistory

Inventory

- InventoryLive
- InventoryStock
- StockTransactions
- WastageLogs

Platform

- Notifications
- AuditLogs
- Settings
- RewardClaims
- LoyaltyStreaks

---

# Technology Stack

Frontend

- Flutter
- Flutter Web (Customer Website)

Backend

- FastAPI
- PostgreSQL
- SQLAlchemy
- Alembic
- JWT
- WebSockets

Deployment

- Docker
- Nginx
- VPS
- Cloudflare

---

# Future Roadmap

Customer

- Loyalty Levels
- Coupons
- Favorite Restaurants
- Favorite Orders

Restaurant

- Supplier Management
- Purchase Orders
- Expense Tracking
- AI Analytics
- AI Inventory Suggestions
- Thermal Printer
- Kitchen Printer
- Offline Mode
- Customer Feedback

Platform

- Subscription Plans
- Billing
- White Label
- Franchise Support
- API Integrations
- Multi-language

---

# Complete Business Workflow

```
Platform Admin

↓

Create Restaurant

↓

Restaurant Created

↓

Manager Configures Restaurant

↓

Manager Creates Staff

↓

Restaurant Starts Operating

↓

Customers Order Using

• Customer App

• Customer Website

• Table Tablet

• Self Checkout

• Counter POS

↓

Orders Enter Pending State

↓

60 Seconds Countdown

↓

Kitchen Accepts

↓

Preparing

↓

Ready

↓

Served / Pickup

↓

Payment

↓

Receipt Generated

↓

Optional Reward Claim

↓

Inventory Updated

↓

Reports Updated

↓

Restaurant Growth
```

---

# CK RMS Mission

To build a modern, scalable, cloud-native Restaurant Management System that unifies customer ordering, staff operations, and platform management while providing a seamless experience across mobile, desktop, tablets, kiosks, and the web.