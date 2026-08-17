const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(express.json());

// Load mock customer database
const customersPath = path.join(__dirname, "data", "customers.json");
const customerData = JSON.parse(fs.readFileSync(customersPath, "utf8"));

// Track customers successfully authenticated
const authenticatedCustomers = new Set();

// --------------------------------------------------
// TOOL 1: Verify Customer
// --------------------------------------------------
function verifyCustomer(args) {
  const { customer_id, verification_code } = args;

  const customer = customerData.customers.find(
    (c) => c.customer_id.toUpperCase() === customer_id.toUpperCase()
  );

  // Customer does not exist
  if (!customer) {
    return JSON.stringify({
      status: "failed",
      verified: false
    });
  }

  // Verification code is wrong
  if (customer.verification_code !== verification_code) {
    return JSON.stringify({
      status: "failed",
      verified: false
    });
  }

  // Customer and verification code are correct
  // Mark customer as authenticated
  authenticatedCustomers.add(customer.customer_id);

  return JSON.stringify({
    status: "success",
    customer_id: customer.customer_id,
    verified: true
  });
}

// --------------------------------------------------
// TOOL 2: Log Promise to Pay
// --------------------------------------------------
function logPromiseToPay(args) {
  const { customer_id, amount, payment_date } = args;

  // Authentication gate
  if (!authenticatedCustomers.has(customer_id)) {
    return JSON.stringify({
      status: "failed",
      code: "AUTHENTICATION_REQUIRED",
      message:
        "Customer must successfully complete verify_customer before recording a Promise-to-Pay."
    });
  }

  console.log("PROMISE TO PAY:", {
    customer_id,
    amount,
    payment_date
  });

  return JSON.stringify({
    status: "success",
    promise_id: "PTP-1001"
  });
}

// --------------------------------------------------
// TOOL 3: Send Payment Link
// --------------------------------------------------
function sendPaymentLink(args) {
  const { customer_id, amount, channel } = args;

  // Authentication gate
  if (!authenticatedCustomers.has(customer_id)) {
    return JSON.stringify({
      status: "failed",
      code: "AUTHENTICATION_REQUIRED",
      message:
        "Customer must successfully complete verify_customer before a payment link can be provided."
    });
  }

  console.log("PAYMENT LINK REQUEST:", {
    customer_id,
    amount,
    channel
  });

  const paymentLink = "https://example.com/pay/PTP-1001";

  return JSON.stringify({
    status: "success",
    payment_link: paymentLink
  });
}

// --------------------------------------------------
// TOOL 4: Escalate to Agent
// --------------------------------------------------
function escalateToAgent(args) {
  const { customer_id, reason, notes } = args;

  console.log("ESCALATION REQUEST:", {
    customer_id,
    reason,
    notes
  });

  return JSON.stringify({
    status: "success",
    ticket_id: "ESC-1001"
  });
}

// --------------------------------------------------
// TOOL 5: Mark Disposition
// --------------------------------------------------
function markDisposition(args) {
  const { customer_id, status, notes } = args;

  // Allowed final dispositions
  const allowedStatuses = [
    "PTP_COMMITTED",
    "ALREADY_PAID",
    "DISPUTE",
    "HARDSHIP",
    "WRONG_NUMBER",
    "DO_NOT_CALL",
    "NO_INPUT",
    "ESCALATED",
    "CALL_COMPLETED"
  ];

  // Reject invalid dispositions
  if (!allowedStatuses.includes(status)) {
    console.log("INVALID DISPOSITION:", {
      customer_id,
      status,
      notes
    });

    return JSON.stringify({
      status: "failed",
      code: "INVALID_DISPOSITION",
      message: `Invalid disposition: ${status}`
    });
  }

  console.log("DISPOSITION REQUEST:", {
    customer_id,
    status,
    notes
  });

  return JSON.stringify({
    status: "success",
    disposition_id: "DISP-1001",
    customer_id: customer_id,
    disposition: status,
    notes: notes,
    next_action: "NO_FURTHER_COLLECTION_ACTION",
    message: "Disposition recorded successfully."
  });
}

// --------------------------------------------------
// VAPI WEBHOOK
// --------------------------------------------------
app.post("/webhook", (req, res) => {
  console.log("\n========== VAPI REQUEST ==========");
  console.log(JSON.stringify(req.body, null, 2));

  const message = req.body.message;

  // Make sure this is a tool call request
  if (!message || message.type !== "tool-calls") {
    return res.status(200).json({
      message: "Webhook received"
    });
  }

  const toolCalls = message.toolCallList || [];

  const results = toolCalls.map((toolCall) => {
    const toolName = toolCall.name;
    const args = toolCall.arguments || {};

    let result;

    try {
      switch (toolName) {
        case "verify_customer":
          result = verifyCustomer(args);
          break;

        case "log_promise_to_pay":
          result = logPromiseToPay(args);
          break;

        case "send_payment_link":
          result = sendPaymentLink(args);
          break;

        case "escalate_to_agent":
          result = escalateToAgent(args);
          break;

        case "mark_disposition":
          result = markDisposition(args);
          break;

        default:
          result = `Unknown tool: ${toolName}`;
      }
    } catch (error) {
      console.error("Tool error:", error);

      result = `Error executing tool ${toolName}`;
    }

    return {
      toolCallId: toolCall.id,
      result: String(result)
    };
  });

  return res.status(200).json({
    results
  });
});

// --------------------------------------------------
// BASIC HEALTH CHECK
// --------------------------------------------------
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "Kapture Collections Voicebot backend is running"
  });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Kapture backend running on http://localhost:${PORT}`);
  console.log(`Vapi webhook: http://localhost:${PORT}/webhook`);
});