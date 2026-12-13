# Property Management Mobile App — MVP Feature Requirements

## Product vision

**Your property, under your control. Wherever you are.**

A mobile-first property management platform for owners who live away from their rental properties. It gives owners visibility and control over three essentials:

1. **Money:** How much rent is being received, and where is it going?
2. **People:** Who is living in the property, and what are they reporting?
3. **Property:** What needs fixing, how much is it costing, and has it actually been fixed?

The initial product should focus on visibility, accountability, and convenience rather than trying to become a complete property-management ERP.

## 1. Core MVP modules

### 1.1 Property dashboard

- Total properties and rental units.
- Occupied and vacant properties.
- Monthly expected versus received rent.
- Pending tenant complaints.
- Ongoing and overdue repairs.
- Monthly income and expenses.

### 1.2 Rent management

- Track monthly rent for each tenant.
- Show paid, pending, and overdue status.
- Maintain payment history and receipts.
- Send automatic rent-due reminders.
- Record cash, bank-transfer, or online payments.
- Track late payments and outstanding balances.

### 1.3 Tenant complaints and maintenance

- Allow tenants to submit complaints through the app or portal.
- Attach photos and videos of reported problems.
- Categorize issues (plumbing, electrical, structural, etc.).
- Set priority (low, medium, urgent).
- Assign contractors or caretakers.
- Track status: Reported → In Progress → Completed.
- Record repair costs and upload invoices.

### 1.4 Tenant and lease management

- Tenant profiles and contact information.
- Assign tenants to properties and units.
- Upload rental agreements.
- Record rent amount and payment due date.
- Track lease start and expiry dates.
- Track security deposits.
- Send lease-renewal reminders.

### 1.5 Expenses and financial reports

- Record property-related expenses.
- Categorize maintenance, utilities, taxes, and other expenses.
- Upload expense receipts.
- Calculate monthly rental income.
- Calculate net rental income after expenses.
- Generate monthly financial statements.

### 1.6 Notifications and activity log

- Rent-payment notifications.
- New tenant-complaint notifications.
- Repair-completion notifications.
- Upcoming lease-expiry alerts.
- Expense notifications.
- Activity history showing who performed each action and when.

## 2. Features especially useful for overseas owners

These features can differentiate the product from a basic landlord record-keeping app.

| Feature | Why it matters |
|---|---|
| Multiple currencies | Let owners view rental income in the local currency and their preferred home currency. |
| Remote access | Access property information from anywhere. |
| Caretaker/manager account | Assign a local person to handle day-to-day activities. |
| Approval workflow | Require owner approval for repairs above a configurable amount. |
| Before-and-after repair photos | Help owners verify that reported maintenance was completed. |
| Document storage | Store ownership documents, rental agreements, and receipts. |
| Emergency alerts | Notify owners promptly about urgent property issues. |
| Monthly summaries | Send a monthly report so owners do not have to open the app to stay informed. |

### Example maintenance workflow

1. A caretaker or tenant reports a leaking water pipe.
2. They upload photos and describe the issue.
3. The owner receives a notification.
4. The caretaker submits an estimated repair cost.
5. The owner approves or rejects the expense.
6. The repair is carried out.
7. The caretaker uploads completion photos and the invoice.
8. The owner can review the completed work and final cost.

This gives the owner visibility and control without requiring them to be physically present.

## 3. User roles and permissions

Build three access levels.

| Role | Main permissions |
|---|---|
| **Property owner** | Full dashboard access, financial information, repair approvals, tenant management, and reports. |
| **Tenant** | View rent details and payment history, submit complaints, and track maintenance requests. |
| **Caretaker / manager** | Manage assigned tenants, record rent, report issues, coordinate repairs, and upload receipts. |

Owners should be able to invite tenants and caretakers without sharing their own login credentials. Access should be limited by property and role.

## 4. Recommended MVP development scope

Avoid building a complete property-management ERP in the first release. Start with these capabilities:

| Priority | Feature |
|---:|---|
| 1 | User authentication and role management |
| 2 | Property and unit management |
| 3 | Tenant management |
| 4 | Rent tracking and payment history |
| 5 | Maintenance and complaint management |
| 6 | Expense tracking |
| 7 | Notifications and reminders |
| 8 | Dashboard and monthly reports |
| 9 | Document and image uploads |

### Product experience recommendation

- Build the owner experience as a mobile-first application.
- Provide tenant and caretaker access through a simple, mobile-friendly web portal.
- Do not require tenants to install an app just to report a maintenance issue.
- Keep the main owner dashboard focused on rent, open complaints, repair progress, and expenses.

## 5. Product positioning

Suggested positioning:

> **Your property, under your control. Wherever you are.**

The product's central promise is to give overseas property owners peace of mind through transparency into their money, tenants, and property condition.
