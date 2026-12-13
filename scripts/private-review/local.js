// Bundled only by the private, standalone viewer. No remote client or account.
function unavailable() {
  const message = "This action is offline in the private review.";
  parent.review.notice(message);
  return Promise.resolve({ data: {}, error: new Error(message) });
}

const auth = {
  getUser: async () => ({ data: { user: null } }),
  getSession: async () => ({ data: { session: null } }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  signOut: async () => ({ error: null }),
  signInWithPassword: unavailable,
  signInWithOAuth: unavailable,
  signUp: unavailable,
  resetPasswordForEmail: unavailable,
  updateUser: unavailable,
};

export const supabase = {
  auth,
  from() {
    // Let the feedback catalogue load in read-only mode.
    const query = {
      select: () => query,
      order: () => query,
      eq: () => query,
      then: (ok) => ok({ data: [], error: null }),
      insert: unavailable,
      update: () => ({ eq: unavailable }),
    };
    return query;
  },
};
export const lovable = { auth };
export const getPaperPlanes = unavailable;
export const redeemSlpInvite = unavailable;
export const createSlpInvite = unavailable;
