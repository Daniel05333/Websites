/** Errors that are safe to show to the end user, with an HTTP status and a stable code. */
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = "Not found") => new AppError("not_found", what, 404);
export const forbidden = () => new AppError("forbidden", "You don't have access to this resource.", 403);
export const slotTaken = () =>
  new AppError("slot_unavailable", "This time is no longer available. Please choose another time.", 409);
