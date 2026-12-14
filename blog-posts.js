// =====================================================================
// MY TRAVEL BLOG — edit this list only. One { ... } = one post. Newest first is not needed (sorted by date).
//
//   id      : short unique name, no spaces (used in the link), e.g. 'pai-2022'
//   title   : English title          titleTH : Thai title (optional)
//   date    : '2024-01-15' (year-month-day, used for sorting)
//   place   : the "name" of the place in travel-places.js → adds "See on map" / "Read story" links
//   cover   : photo file or link (optional), e.g. 'travel_photos/inthanon.jpg'
//   text    : the story in English.   textTH : the story in Thai (optional)
//             Leave an EMPTY LINE between paragraphs. Write between the ` ` marks.
//   photos  : more photos shown under the story (optional), e.g. ['travel_photos/a.jpg', 'travel_photos/b.jpg']
//
// The post below is an EXAMPLE — replace it with your own.
// =====================================================================
const BLOG_POSTS = [
    {
        id: 'inthanon-example',
        title: 'Sunrise at Doi Inthanon (example)',
        titleTH: 'พระอาทิตย์ขึ้นที่ดอยอินทนนท์ (ตัวอย่าง)',
        date: '2024-01-20',
        place: 'Doi Inthanon (example)',
        cover: '',
        text: `This is an example post. Write your own story here.

Leave an empty line to start a new paragraph.`,
        textTH: `นี่คือโพสต์ตัวอย่าง เขียนเรื่องเล่าของคุณตรงนี้

เว้นบรรทัดว่างหนึ่งบรรทัดเพื่อขึ้นย่อหน้าใหม่`,
        photos: []
    },
];
