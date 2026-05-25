export class WaitlistState {
  #attempted = new Set();
  #completed = new Set();

  hasAttempted(id) {
    return this.#attempted.has(id);
  }

  markAttempted(id) {
    this.#attempted.add(id);
  }

  hasCompleted(id) {
    return this.#completed.has(id);
  }

  markCompleted(id) {
    this.#attempted.add(id);
    this.#completed.add(id);
  }

  summary() {
    return {
      attempted: this.#attempted.size,
      completed: this.#completed.size
    };
  }
}
