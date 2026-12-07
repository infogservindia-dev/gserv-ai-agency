/**
 * Canned demo replies (Phase 1).
 *
 * CLIENT-SAFE: no server imports, no secrets. Used as the DEMO MODE
 * fallback for the WhatsApp assistant — both by the client (when the AI
 * API is unavailable) and by the server AI route (when no AI provider is
 * configured). These are example answers for a coaching institute; they
 * are labelled as simulated in the UI and must never be presented as
 * real AI answers or real business facts.
 */

export function whatsappReply(q: string): string {
  const s = q.toLowerCase();
  // Specific topics first, so "what are the fees for NEET batches?" answers about fees.
  if (s.includes("discount") || s.includes("offer") || s.includes("scholarship") || s.includes("concession"))
    return "Yes — this example institute gives a 10% discount on the first batch, and a 20% discount for two students joining together. Want me to check the discount for your course?";
  if (s.includes("fee") || s.includes("price") || s.includes("cost") || s.includes("charges") || s.includes("payment") || s.includes("installment") || s.includes("emi"))
    return "Our example fee is ₹4,999 for a 3-month batch, payable in 2 instalments. Want me to book a seat for you?";
  if (s.includes("admission") || s.includes("admit") || s.includes("join") || s.includes("enrol") || s.includes("enroll") || s.includes("register") || s.includes("interested"))
    return "To take admission, just fill the enquiry form or visit the centre with your ID proof — our team will confirm your batch the same day. Shall I start your admission?";
  if (s.includes("batch") || s.includes("class") || s.includes("course") || s.includes("subject"))
    return "We have morning (8am–12pm) and evening (4pm–8pm) batches starting every Monday, for Class 10, Class 12, NEET and JEE. Which batch would you like?";
  if (s.includes("neet") || s.includes("jee") || s.includes("exam") || s.includes("test") || s.includes("board"))
    return "Yes, we have special batches for NEET, JEE and board exams, with weekly tests and previous-year papers. Which exam are you preparing for?";
  if (s.includes("teacher") || s.includes("faculty") || s.includes("sir") || s.includes("madam") || s.includes("tutor"))
    return "Our example teachers have 10+ years of experience and take small batches of 25 students, so every student gets attention. Want to meet a teacher in a free trial class?";
  if (s.includes("demo") || s.includes("trial") || s.includes("free class") || s.includes("sample"))
    return "Yes — you can attend one free trial class before joining. Shall I book your free trial class for tomorrow?";
  if (s.includes("seat") || s.includes("available") || s.includes("vacancy") || s.includes("full"))
    return "Yes, seats are available in both morning and evening batches, but they fill fast — only a few seats are left in the Monday batch. Want me to hold a seat for you?";
  if (s.includes("location") || s.includes("address") || s.includes("where") || s.includes("reach") || s.includes("direction") || s.includes("near"))
    return "We are located in the city centre, near the main market — easy to reach by bus and auto. Shall I send you the location on WhatsApp?";
  if (s.includes("contact") || s.includes("call") || s.includes("phone") || s.includes("number") || s.includes("whatsapp"))
    return "You can call or WhatsApp us on our example number 98765 43210, between 8am and 8pm. Shall I ask the team to call you back?";
  if (s.includes("timing") || s.includes("time") || s.includes("when") || s.includes("hours") || s.includes("open") || s.includes("close"))
    return "Our example timings are 8am–12pm and 4pm–8pm, Monday to Saturday. The morning batch starts at 8am — would you like the morning or evening batch?";
  if (s.includes("thank"))
    return "You are most welcome! If you have any more questions about fees, timings or admission, just ask me here.";
  if (s.includes("hello") || s.includes("hi") || s.includes("hey") || s.includes("namaste") || s.includes("good morning") || s.includes("good afternoon") || s.includes("good evening"))
    return "Hello! Welcome to our example institute. I can help you with fees, timings, batches, admission or location — what would you like to know?";
  return "I can help you with fees, timings, batches, admission, location and discounts — just ask me about any of those. For anything else, I can connect you to our team. What would you like to know?";
}
