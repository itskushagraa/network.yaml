// Key names kept from the hackathon build so existing sessions survive.
const USER_ID_KEY = "localBranchUserId";
const USER_EMAIL_KEY = "localBranchUserEmail";

export function storeCurrentUser(user) {
  if (!user?.id) {
    return;
  }

  window.localStorage.setItem(USER_ID_KEY, user.id);
  if (user.email) {
    window.localStorage.setItem(USER_EMAIL_KEY, user.email);
  }
}

export function getStoredUserId() {
  return window.localStorage.getItem(USER_ID_KEY);
}

export function getStoredUserEmail() {
  return window.localStorage.getItem(USER_EMAIL_KEY);
}
