import { useRef, useState } from "react";
import testImage from "./assets/test.jpg";
import testHero from "./assets/Sijal Pashupati.jpg";

const items = [
  {
    title: "LAPTOPS FOR THE FUTURE",
    description:
      "The new 18 inch bezel-less display offering a 4K display with smart screen feature.",
    image: testImage,
  },
  {
    title: "POWER WITHOUT LIMITS",
    description:
      "Experience next-generation performance with powerful hardware built for your everyday needs.",
    image: testHero,
  },
  {
    title: "DESIGNED FOR CREATORS",
    description:
      "A beautiful high-resolution display with the performance you need to create anywhere.",
    image: testImage,
  },
  {
    title: "WORK. PLAY. ANYWHERE.",
    description:
      "Lightweight, powerful and designed to keep up with your work and entertainment.",
    image: testHero,
  },
];

function Carousel() {
  const [current, setCurrent] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startX = useRef(0);

  function handlePointerDown(e) {
    setDragging(true);

    startX.current = e.clientX;

    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    if (!dragging) return;

    const distance = e.clientX - startX.current;

    setDragX(distance);
  }

  function handlePointerUp() {
    if (!dragging) return;

    setDragging(false);

    if (dragX < -100 && current < items.length - 1) {
      setCurrent((prev) => prev + 1);
    }

    else if (dragX > 100 && current > 0) {
      setCurrent((prev) => prev - 1);
    }

    setDragX(0);
  }

  function goToPage(index) {
    setCurrent(index);
    setDragX(0);
  }

  const item = items[current];

  return (
    <section className="relative w-full h-[600px] overflow-hidden">

      {/* LEFT SIDE */}

      <div className="absolute left-[150px] top-[110px] w-[390px]">

        <h1 className="text-3xl font-bold text-[#4d2cc4]">
          {item.title}
        </h1>

        <p className="mt-3 text-gray-500 text-lg">
          {item.description}
        </p>

        <div className="flex gap-3 mt-10">

          <button
            className="
              w-[140px]
              h-[52px]
              border-2
              border-[#7650ff]
              font-semibold

              shadow-[2px_4px_9px_rgba(0,0,0,0.3),_-2px_-4px_9px_#fcfcfc]
      hover:scale-[1.03] 
      active:scale-[1]
      cursor-pointer
      
      active:shadow-[2px_4px_9px_rgba(0,0,0,0.2),_-2px_-4px_9px_rgba(250,250,250,1)]
      hover:shadow-[2px_4px_9px_rgba(0,0,0,0.4),_-2px_-4px_9px_rgba(250,250,250,1)]
      transition duration-150 ease-in-out
      active:translate-y-0.5
      select-none
            "
          >
            SHOP NOW
          </button>

          <button
            className="
              w-[140px]
              h-[52px]
              bg-[#4924c4]
              text-white
              font-semibold

              shadow-[2px_4px_9px_rgba(0,0,0,0.3),_-2px_-4px_9px_#fcfcfc]
      hover:scale-[1.03] 
      active:scale-[1]
      cursor-pointer
      hover:bg-[#3c206d]
      active:shadow-[2px_4px_9px_rgba(0,0,0,0.2),_-2px_-4px_9px_rgba(250,250,250,1)]
      hover:shadow-[2px_4px_9px_rgba(0,0,0,0.4),_-2px_-4px_9px_rgba(250,250,250,1)]
      transition duration-150 ease-in-out
      active:translate-y-0.5
      select-none
            "
          >
            ADD TO CART
          </button>

        </div>

      </div>


      {/* RIGHT SIDE */}

      <div
        className="
          flex
          items-center
          h-fit
          w-fit
          flex-col
          absolute
          gap-4
          right-[150px]
          top-[110px]
        "
      >

        {/* VIEWPORT */}

        <div
          className="
            w-[600px]
            h-[400px]
            overflow-hidden
            rounded-3xl
            touch-pan-y
            cursor-grab
          "
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >

          {/* TRACK */}

          <div
            className={`
              flex
              h-full
              ${dragging ? "cursor-grabbing" : ""}
              
            `}
            style={{
              transform: `
                translateX(
                  calc(
                    ${-current * 600}px + ${dragX}px
                  )
                )
              `,

              transition: dragging
                ? "none"
                : "transform 300ms ease",
            }}
          >

            {/* ALL IMAGES */}

            {items.map((item, index) => (

              <div
                key={index}
                className="
                  shrink-0
                  w-[600px]
                  h-[400px]
                  border-4
                  rounded-3xl
                  overflow-hidden
                "
              >

                <img
                  src={item.image}
                  alt={item.title}
                  draggable="false"
                  className="
                    w-full
                    h-full
                    object-cover
                    select-none
                    select-none
                  "
                  onDragStart={(e) => e.preventDefault()}
                  
                />

              </div>

            ))}

          </div>

        </div>


        {/* PAGINATION */}

        <div
          className="
            flex
            items-center
            gap-4
            select-none
          "
        >

          <button
            onClick={() =>
              current > 0 &&
              goToPage(current - 1)
            }
            className="text-2xl cursor-pointer"
          >
            ‹
          </button>


          {items.map((_, index) => (

            <button
              key={index}
              onClick={() => goToPage(index)}
              className={`
                w-[15px]
                h-[15px]
                rounded-full
                transition-all
                duration-200

                ${
                  current === index
                    ? "bg-[#522E92] scale-110"
                    : "bg-gray-300"
                }
             cursor-pointer `}
            />

          ))}


          <button
            onClick={() =>
              current < items.length - 1 &&
              goToPage(current + 1)
            }
            className="text-2xl cursor-pointer"
          >
            ›
          </button>

        </div>

      </div>

    </section>
  );
}

export default Carousel;