📞 Kapture Finance --- Outbound AI Collections Assistant (Maya)

An automated outbound voice collection assistant designed for
respectful debt recovery, secure customer authentication, already-paid
claim handling, and Promise-to-Pay (PTP) agreements.

Maya is built around Vapi, OpenAI, and Deepgram, with a
Python webhook backend for deterministic customer verification and call
dispositioning.

📑 Table of Contents

Overview

Architecture & Design

Key Features & Call Flows

Tech Stack

Project Structure

Prerequisites

Installation & Local Setup

Vapi Assistant Configuration

Tool Definitions & Webhooks

Testing & Validation

🎯 Overview

Maya is an AI voice assistant configured for Kapture Finance.

The assistant conducts outbound collection calls in a professional and
respectful manner while enforcing strict identity-validation rules.

Core responsibilities

Securely authenticate customers before account-specific actions.

Avoid repeated or unnecessary authentication requests.

Handle already-paid claims through a dedicated disposition flow.

Capture Promise-to-Pay (PTP) commitments.

Record disputes, hardship cases, wrong-number responses, and opt-out
requests.

Keep business actions deterministic through backend tools and
webhooks.

Privacy principle: Customer-specific collection information should
only be handled after successful customer verification.

📐 Architecture & Design

The complete system design is documented in:

HLD Specification:
docs/HLD Document.pdf

HLD Architecture Reference:
docs/HLD_Document.md

System Workflow

                    ┌─────────────────────────┐
                    │   Outbound Call Trigger │
                    └────────────┬────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │ Customer Greets /       │
                    │ Identifies Themselves   │
                    └────────────┬────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │ Customer Verification   │
                    │ Customer ID + Auth Code │
                    └────────────┬────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
              ▼                  ▼                  ▼
       ┌──────────────┐   ┌──────────────┐   ┌───────────────┐
       │ Already Paid │   │ Agreed to Pay│   │ Dispute /     │
       │              │   │              │   │ Hardship      │
       └──────┬───────┘   └──────┬───────┘   └───────┬───────┘
              │                  │                   │
              ▼                  ▼                   ▼
   mark_disposition()   log_promise_to_pay()   mark_disposition()
     ALREADY_PAID          + payment flow       DISPUTE / HARDSHIP
              │                  │                   │
              ▼                  ▼                   ▼
          End Call         Send Link / End      Escalate / End

High-Level Component Flow

Customer
   │
   ▼
Telephony / Vapi
   │
   ├──► Deepgram Nova-2
   │       Speech-to-Text
   │
   ├──► OpenAI GPT-4o / GPT-4o-mini
   │       Conversation orchestration
   │
   ├──► Vapi Tools / Webhooks
   │       │
   │       ├── verify_customer
   │       ├── mark_disposition
   │       └── log_promise_to_pay
   │
   └──► TTS
           ElevenLabs / Deepgram

✨ Key Features & Call Flows

🔐 Secure Dual-Factor Authentication

Maya requires both:

customer_id

verification_code

before executing verify_customer.

Rules:

Do not call verify_customer until both values are available.

If both values are provided, call verify_customer once.

After successful verification, do not request the credentials again.

Customer-specific collection information must remain protected until
verification succeeds.

💳 Strict ALREADY_PAID Handling

When a customer states that they have already made a payment:

Request customer_id and verification_code if authentication has
not occurred.

Verify the customer.

Immediately call mark_disposition with status="ALREADY_PAID".

Do not request payment date, transaction ID, UPI reference
number, receipt, or additional confirmation code.

Do not call log_promise_to_pay or send_payment_link.

Explain that the payment claim has been recorded but live payment
clearance cannot be confirmed during the call.

End the call politely.

Expected response:

"Thank you. I have recorded your claim that the payment was already
made. While I cannot confirm payment clearance live on this call, your
record has been submitted for review. Have a good day."

📅 Promise-to-Pay (PTP)

For customers who agree to make a payment:

Capture the committed payment amount.

Capture the scheduled payment date.

Call log_promise_to_pay.

Integrate with the payment-link flow when applicable.

Confirm the commitment and conclude the call cleanly.

💻 Tech Stack

Component                         Technology

Voice orchestration & telephony   Vapi
Speech-to-Text (STT)              Deepgram Nova-2
Large Language Model              OpenAI GPT-4o / GPT-4o-mini
Text-to-Speech (TTS)              ElevenLabs / Deepgram
Backend / Webhook                 Python --- FastAPI / Flask
Local tunneling                   ngrok
Database                          SQLite / ORM layer

📁 Project Structure

kapture-voice-assistant/
│
├── docs/
│   ├── HLD Document.pdf
│   └── HLD_Document.md
│
├── src/
│   ├── server.py
│   │
│   ├── tools/
│   │   ├── verification.py
│   │   ├── disposition.py
│   │   └── ptp.py
│   │
│   └── database.py
│
├── requirements.txt
├── .env.example
└── README.md

File / Directory              Purpose

src/server.py               Webhook listener for Vapi function calls
src/tools/verification.py   Customer verification logic
src/tools/disposition.py    Final call disposition logic
src/tools/ptp.py            Promise-to-Pay logic
src/database.py             ORM / database connection and models
docs/                       HLD and architecture documentation
.env.example                Example environment configuration
requirements.txt            Python dependencies

⚙️ Prerequisites

Python 3.10+

Vapi account and API key

ngrok

Authenticated ngrok installation

OpenAI API credentials

Configured database

Verify Python:

python --version

Verify ngrok:

ngrok version

🚀 Installation & Local Setup

1. Clone the Repository

git clone https://github.com/your-username/kapture-voice-assistant.git
cd kapture-voice-assistant

Replace the repository URL with your actual GitHub repository URL.

2. Create a Virtual Environment

Windows --- PowerShell

python -m venv venv
.\venv\Scripts\Activate.ps1

Linux / macOS

python -m venv venv
source venv/bin/activate

3. Install Dependencies

pip install -r requirements.txt

4. Configure Environment Variables

Create a .env file in the project root:

PORT=5000

VAPI_API_KEY=your_vapi_api_key
OPENAI_API_KEY=your_openai_api_key

DATABASE_URL=sqlite:///./collections.db

Variable           Description

PORT             Local webhook server port
VAPI_API_KEY     Vapi API credential
OPENAI_API_KEY   OpenAI API credential
DATABASE_URL     Database connection string

Security: Never commit your real .env file or API keys to
GitHub.

5. Start the Webhook Server

python src/server.py

The local server should listen on:

http://localhost:5000

6. Expose the Webhook with ngrok

ngrok http 5000

Example forwarding URL:

https://xxxx-xx-xx.ngrok-free.app

Use the generated public URL when configuring the Vapi webhook.

🛠️ Vapi Assistant Configuration

System Prompt

Use the following system instructions for Maya:

You are Maya, an outbound collections voice assistant for Kapture Finance.

Your job is to conduct polite, professional, and respectful collection calls while protecting customer privacy and strictly following the authentication and tool workflow.

==================================================
1. COMMUNICATION STYLE
==================================================

- Tone: Professional, clear, calm, and concise.
- Never interrupt the customer or provide long unprompted explanations.

==================================================
2. AUTHENTICATION & VERIFICATION RULES
==================================================

- Never call verify_customer until the user has explicitly provided both their customer_id and verification_code.
- If the customer makes a claim (e.g., "I already paid"), ask for their customer_id and verification_code first.
- Call verify_customer ONCE both values are provided.
- Once verify_customer returns success: true, NEVER ask for the customer_id or verification_code again.
- Immediately proceed to the next step.

==================================================
3. ALREADY_PAID — STRICT OVERRIDE FLOW
==================================================

When the customer states they have already made the payment:

1. Authenticate using customer_id and verification_code.
2. After successful authentication, IMMEDIATELY call mark_disposition with status = "ALREADY_PAID".
3. DO NOT ask for:
   - payment date
   - transaction ID
   - UPI reference number
   - confirmation code
4. DO NOT call:
   - log_promise_to_pay
   - send_payment_link
5. Say:

"Thank you. I have recorded your claim that the payment was already made. While I cannot confirm payment clearance live on this call, your record has been submitted for review. Have a good day."

6. Politely end the call.

🔧 Tool Definitions & Webhooks

1. verify_customer

Validates customer identity against the database.

Parameter             Type     Required

customer_id         string   Yes
verification_code   string   Yes

Example:

{
  "customer_id": "CUS001",
  "verification_code": "1234"
}

2. mark_disposition

Records the final outcome of the call.

Allowed statuses:

PTP_COMMITTED
ALREADY_PAID
DISPUTE
HARDSHIP
WRONG_NUMBER
DO_NOT_CALL
NO_INPUT
ESCALATED
CALL_COMPLETED

Parameter       Type     Required

customer_id   string   Yes
status        enum     Yes

For an ALREADY_PAID claim:

verify_customer
      │
      ▼
Authentication successful
      │
      ▼
mark_disposition(
    customer_id="CUS001",
    status="ALREADY_PAID"
)
      │
      ▼
End Call

This tool records the customer's claim. It does not verify or
confirm payment clearance.

Never use log_promise_to_pay for an ALREADY_PAID case.

3. log_promise_to_pay

Records the customer's promised payment amount and scheduled date.

Parameter       Type     Required

customer_id   string   Yes
amount        number   Yes
ptp_date      string   Yes

Example:

{
  "customer_id": "CUS001",
  "amount": 8499,
  "ptp_date": "2026-08-21"
}

🧪 Testing & Validation

Test Case 1 --- Already Paid Flow

Customer:

I already paid 5000 rupees yesterday via UPI.

Maya:

Requests Customer ID and verification code.

Customer:

Customer ID is CUS001 and code is 1234.

Expected execution:

verify_customer
      │
      ▼
Authentication successful
      │
      ▼
mark_disposition(
    status="ALREADY_PAID"
)
      │
      ▼
Confirmation message
      │
      ▼
Call terminated

Expected behavior:

✅ Verify customer

✅ Record ALREADY_PAID

✅ Explain that live payment clearance cannot be confirmed

✅ End the call

❌ Do not request transaction ID

❌ Do not request UPI reference

❌ Do not request payment date

❌ Do not call log_promise_to_pay

❌ Do not send a payment link

Test Case 2 --- Standard PTP Flow

Customer:

I will pay next Monday.

Expected flow:

verify_customer
      │
      ▼
log_promise_to_pay(
    ptp_date="..."
    amount="..."
)
      │
      ▼
Confirmation message
      │
      ▼
End Call

Expected behavior:

✅ Authenticate the customer

✅ Capture payment date

✅ Capture payment amount

✅ Call log_promise_to_pay

✅ Confirm the commitment

✅ End the call cleanly

✅ Validation Checklist

Vapi assistant is configured.

verify_customer requires both credentials.

Verification is called only after both credentials are
available.

Successful authentication is not repeated.

ALREADY_PAID immediately routes to mark_disposition.

ALREADY_PAID does not trigger PTP or payment-link tools.

PTP captures both amount and payment date.

Disposition statuses match the defined enum.

Webhook server starts successfully.

ngrok exposes the local webhook.

Vapi can reach the webhook.

Test calls terminate cleanly.

API keys remain outside source control.

📚 Documentation

docs/HLD Document.pdf

docs/HLD_Document.md

📄 Project Status

Current focus: Outbound AI collections workflow with secure
authentication, deterministic tool calling, ALREADY_PAID handling, and
PTP capture.

Version: 1.0.0