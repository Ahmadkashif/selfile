export const tabs = [["questions", "Questions"], ["papers", "Papers and record"], ["notes", "Notes to read"], ["link", "Customer's own link"], ["print", "Read back and print"]] as const;
export type Tab = (typeof tabs)[number][0];
