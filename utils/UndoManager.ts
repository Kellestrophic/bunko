// utils/UndoManager.ts

export type UndoCommand = {
  label?: string;
  do: () => void;
  undo: () => void;
};

class UndoManager {
  private undoStack: UndoCommand[] = [];
  private redoStack: UndoCommand[] = [];
  private maxDepth = 100;

  execute(command: UndoCommand) {
    command.do();
    this.undoStack.push(command);

    // new action invalidates redo history
    this.redoStack = [];

    // cap memory
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack.shift();
    }
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  undo() {
    const cmd = this.undoStack.pop();
    if (!cmd) return;

    cmd.undo();
    this.redoStack.push(cmd);
  }

  redo() {
    const cmd = this.redoStack.pop();
    if (!cmd) return;

    cmd.do();
    this.undoStack.push(cmd);
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }

  setMaxDepth(n: number) {
    if (!Number.isFinite(n) || n < 1) return;
    this.maxDepth = Math.floor(n);
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack = this.undoStack.slice(-this.maxDepth);
    }
  }

  snapshot() {
    return {
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      lastUndoLabel: this.undoStack[this.undoStack.length - 1]?.label ?? null,
      lastRedoLabel: this.redoStack[this.redoStack.length - 1]?.label ?? null,
    };
  }
}

/**
 * Global singleton for V1 (simple + reliable).
 * Later we can scope per-collection if desired.
 */
export const undoManager = new UndoManager();
