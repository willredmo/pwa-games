// The game's few icons, drawn so they take the text's colour (an emoji can't).
const PATHS = {
  sword: <path d="M20 3l-1 5-8.500 8.500-3-3L16 5zM5 13l6 6M8 16l-4.500 4.500" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  castle: <path d="M3 21V8h3v3h3V8h6v3h3V8h3v13h-7v-5h-4v5z" fill="currentColor" />,
  book: <path d="M12 6c-2.500-2-5.500-2.300-9-2v14c3.500-.3 6.500 0 9 2 2.500-2 5.500-2.300 9-2V4c-3.500-.3-6.500 0-9 2zM12 6v14" fill="none" stroke="currentColor" strokeWidth="2.300" strokeLinejoin="round" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4.500" fill="currentColor" />
      <path d="M3.500 21c.5-5 4-7 8.500-7s8 2 8.500 7z" fill="currentColor" />
    </>
  ),
  heart: <path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" fill="currentColor" />,
  undo: <path d="M9 4L4 9l5 5M4 9h10a5.500 5.500 0 0 1 0 11h-4" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />,
  play: <path d="M6 3.500l14 8.500-14 8.500z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
};
export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {PATHS[name]}
  </svg>
);
