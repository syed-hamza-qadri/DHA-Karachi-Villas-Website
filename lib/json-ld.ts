/** JSON for a <script type="application/ld+json"> block. "<" is escaped so text such as "</script>" in a listing can never close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\u003c")
