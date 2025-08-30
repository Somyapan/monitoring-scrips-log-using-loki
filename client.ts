// client.ts
for (let i = 0; i < 10; i++) {
  const path = ["", "about", "users", "products", "contact"][i % 5];
  const url = `http://localhost:8000/${path}`;

  console.log(`Sending request to ${url}`);
  try {
    const response = await fetch(url);
    const text = await response.text();
    console.log(`Response from ${url}: ${text.trim()}`);
  } catch (error) {
    console.error(`Error fetching ${url}:`, error);
  }
  // small pause so requests are spread out
  await new Promise((r) => setTimeout(r, 200));
}

