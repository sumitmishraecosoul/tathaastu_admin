const express = require("express");
const router = express.Router();

// Mock data
let queries = [
  { id: "Q001", clientName: "John Doe", queryType: "Astrology", date: "2025-01-15", status: "pending", assignedTo: "Astrologer A", clientEmail: "john@example.com" },
  { id: "Q002", clientName: "Jane Smith", queryType: "Numerology", date: "2025-01-15", status: "in-progress", assignedTo: "Numerologist B", clientEmail: "jane@example.com", solution: { status: "draft", createdAt: "2025-01-15", updatedAt: "2025-01-15" } },
  { id: "Q003", clientName: "Mike Johnson", queryType: "Tarot", date: "2025-01-14", status: "completed", assignedTo: "Tarot Reader C", clientEmail: "mike@example.com", solution: { status: "completed", createdAt: "2025-01-14", updatedAt: "2025-01-14" } },
];

// Store for PPT solutions
let solutions = {};

// Get all queries
router.get("/", (req, res) => {
  res.json({ success: true, data: queries });
});

// Get single query
router.get("/:id", (req, res) => {
  const query = queries.find((q) => q.id === req.params.id);
  if (!query) {
    return res.status(404).json({ success: false, message: "Query not found" });
  }
  res.json({ success: true, data: query });
});

// Create query
router.post("/", (req, res) => {
  const newQuery = {
    id: `Q${String(queries.length + 1).padStart(3, "0")}`,
    ...req.body,
  };
  queries.push(newQuery);
  res.json({ success: true, data: newQuery });
});

// Update query
router.put("/:id", (req, res) => {
  const index = queries.findIndex((q) => q.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Query not found" });
  }
  queries[index] = { ...queries[index], ...req.body };
  res.json({ success: true, data: queries[index] });
});

// Delete query
router.delete("/:id", (req, res) => {
  const index = queries.findIndex((q) => q.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Query not found" });
  }
  queries.splice(index, 1);
  // Also delete associated solution
  delete solutions[req.params.id];
  res.json({ success: true, message: "Query deleted successfully" });
});

// Save PPT Solution
router.post("/:id/solution", (req, res) => {
  const { id } = req.params;
  const { pptData, status } = req.body;
  
  const query = queries.find((q) => q.id === id);
  if (!query) {
    return res.status(404).json({ success: false, message: "Query not found" });
  }

  // Save solution data
  solutions[id] = {
    ...pptData,
    status,
    createdAt: solutions[id]?.createdAt || new Date().toISOString().split("T")[0],
    updatedAt: new Date().toISOString().split("T")[0],
  };

  // Update query with solution status
  const queryIndex = queries.findIndex((q) => q.id === id);
  queries[queryIndex] = {
    ...queries[queryIndex],
    solution: {
      status,
      createdAt: solutions[id].createdAt,
      updatedAt: solutions[id].updatedAt,
    },
    status: status === "completed" ? "completed" : queries[queryIndex].status,
  };

  // Mock email sending for completed solutions
  if (status === "completed" && query.clientEmail) {
    console.log(`📧 Mock: Sending PPT solution to ${query.clientEmail} for query ${id}`);
  }

  res.json({
    success: true,
    message: status === "completed" ? "Solution saved and sent to client" : "Solution saved as draft",
    data: solutions[id],
  });
});

// Get PPT Solution
router.get("/:id/solution", (req, res) => {
  const { id } = req.params;
  const solution = solutions[id];
  
  if (!solution) {
    return res.status(404).json({ success: false, message: "Solution not found" });
  }

  res.json({ success: true, data: solution });
});

// Get Solution History for a client
router.get("/client/:email/history", (req, res) => {
  const { email } = req.params;
  const clientQueries = queries.filter((q) => q.clientEmail === email);
  const history = clientQueries
    .filter((q) => q.solution)
    .map((q) => ({
      queryId: q.id,
      queryType: q.queryType,
      date: q.date,
      solution: solutions[q.id] || null,
      solutionStatus: q.solution,
    }));

  res.json({ success: true, data: history });
});

module.exports = router;

