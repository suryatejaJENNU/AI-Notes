const hasNoteAccess = (note, userId) => {
  return (
    note.user.toString() === userId ||
    note.sharedWith.some(id => id.toString() === userId)
  );
};

export default hasNoteAccess;
