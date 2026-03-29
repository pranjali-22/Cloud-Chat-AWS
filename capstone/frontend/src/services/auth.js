const BASE_URL = "https://uxkun3pslj.execute-api.us-east-1.amazonaws.com/Prod";

export async function loginUser({ username, password }) {
  // console.log("herere")
  try {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();
    console.log("Login response:", data);

    if (!response.ok) {
      throw new Error(data.error || "Login failed");
    }

    return data;
  } catch (err) {
    throw err;
  }
}

export async function registerUser({ username, password, display_name }) {
  try {
    const response = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password, display_name }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Signup failed");
    }

    return data;
  } catch (err) {
    throw err;
  }
}

export async function isUserExists(user) {
    console.log(user);

    
    const res = await fetch(`${BASE_URL}/user/exists?username=${user}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to check user");

    return data; // or data.exists if your API returns { exists: true/false }
}