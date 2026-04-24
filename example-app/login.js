// Login logic
function handleLogin(user, pass) {
  if (user && pass) {
    // Redirect on success
    window.location.href = 'dashboard.html';
  } else {
    alert("Invalid credentials");
  }
}