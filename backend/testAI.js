import { generateAIResponse } from "./services/aiService.js";

async function testAI() {
  try {
    const response = await generateAIResponse(
      "Give 3 tips for online sellers to increase sales."
    );

    console.log("\nAI Response:\n");
    console.log(response);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

testAI();