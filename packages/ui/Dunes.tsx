// The dunes on the Jazla packaging, used where one colour of the page meets the next. Decorative: hidden from readers.
const RIDGES = {
  /** Under a photo or a maroon band, down to the white page. */
  page: [
    ["fill-primary-deep", "M0 62C180 14 330 20 520 52s340 22 520-12 290-20 400 10v60H0Z"],
    ["fill-gold-bright", "M0 84C240 40 420 48 640 70s420 8 560-14 180-8 240 4v50H0Z"],
    ["fill-white", "M0 96C260 62 470 66 700 84s460 2 740-10v40H0Z"],
  ],
  /** Under a light page heading, down to the white page. */
  light: [
    ["fill-dune-deep", "M0 62C180 14 330 20 520 52s340 22 520-12 290-20 400 10v60H0Z"],
    ["fill-gold-bright", "M0 84C240 40 420 48 640 70s420 8 560-14 180-8 240 4v50H0Z"],
    ["fill-white", "M0 96C260 62 470 66 700 84s460 2 740-10v40H0Z"],
  ],
  /** From the white page up into the dune-coloured shelf. */
  shelf: [
    ["fill-dune-deep", "M0 60C200 90 380 20 640 34s420 60 800 10v70H0Z"],
    ["fill-dune", "M0 80c260 20 420-34 700-20s460 34 740 0v54H0Z"],
  ],
  /** From the shelf into the maroon section. */
  deep: [
    ["fill-gold-bright", "M0 50C220 0 400 20 660 54s460-4 780-30v90H0Z"],
    ["fill-primary-deep", "M0 78C260 28 470 48 720 76s420-6 720-26v64H0Z"],
  ],
  /** The ground the footer ends on. */
  foot: [
    ["fill-primary-deep", "M0 42C200 0 380 10 600 39s440 7 840-28v93H0Z"],
    ["fill-primary", "M0 60c240-28 460-14 700 10s460-10 740-24v58H0Z"],
    ["fill-gold-bright", "M0 74c280-21 480-10 740 1s440-7 700-13v42H0Z"],
    ["fill-dune", "M0 80c300-14 500-4 760 0s420-4 680-7v31H0Z"],
  ],
} as const;

export function Dunes({ ridge, className = "" }: { ridge: keyof typeof RIDGES; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 1440 104" preserveAspectRatio="none" className={"dunes " + className}>
      {RIDGES[ridge].map(([fill, d]) => (
        <path key={fill} className={fill} d={d} />
      ))}
    </svg>
  );
}
