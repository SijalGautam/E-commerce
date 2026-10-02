import { useRef, useState } from "react";
import testImage from "./assets/test.jpg"; 
import testHero from "./assets/Sijal Pashupati.jpg"; 

const items = [
  {
    title: "LAPTOPS FOR THE FUTURE",
    description: "The new 18 inch bezel-less display offering a 4K display with smart screen feature.",
    image: testImage, // Changed to forward slash and public path
  },
  {
    title: "POWER WITHOUT LIMITS",
    description: "Experience next-generation performance with powerful hardware built for your everyday needs.",
    image: testHero,
  },
  {
    title: "DESIGNED FOR CREATORS",
    description: "A beautiful high-resolution display with the performance you need to create anywhere.",
    image: testImage,
  },
  {
    title: "WORK. PLAY. ANYWHERE.",
    description: "Lightweight, powerful and designed to keep up with your work and entertainment.",
    image: testHero,
  },
];

function Carousel() {
  const [current, setCurrent] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);

  const startX = useRef(0);

  function handlePointerDown(e) {
    startX.current = e.clientX;
    setDragging(true);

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

    // Dragged far enough → change page
    if (dragX < -100 && current < items.length - 1) {
      setCurrent(current + 1);
    }

    if (dragX > 100 && current > 0) {
      setCurrent(current - 1);
    }

    // Return item to normal position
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
      <div className="absolute left-[112px] top-[110px] w-[390px]">

        <h1 className="text-3xl font-bold text-[#4d2cc4]">
          {item.title}
        </h1>

        <p className="mt-3 text-gray-500 text-lg">
          {item.description}
        </p>

        <div className="flex gap-3 mt-10">
          <button className="
            w-[140px]
            h-[52px]
            border-2
            border-[#7650ff]
            font-semibold
          ">
            SHOP NOW
          </button>

          <button className="
            w-[140px]
            h-[52px]
            bg-[#4924c4]
            text-white
            font-semibold
          ">
            ADD TO CART
          </button>
        </div>

      </div>

<div className="flex items-center h-fit w-fit flex-col absolute gap-4
          right-[112px]
          top-[110px]">



      {/* ITEM / IMAGE */}
      <div className={`
          
          cursor-grab
          select-none
          overflow-hidden
          w-fit
          h-fit 
        `}>
<div
        className={` 
            border-4
            w-[600px]
            h-[400px]
            rounded-3xl
            overflow-clip
          cursor-grab
          items-center
          select-none
          ${dragging ? "cursor-grabbing" : ""}
        `}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: dragging
            ? "none"
            : "transform 300ms ease",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >

        <img
          src={item.image}
          draggable="false"
          alt="Not found"
          className="
          w-full
          h-full
          rounded-2xl
            object-cover
            pointer-events-none
            select-none
          "
        />

      </div>
      </div>
      


      {/* PAGINATION */}
      <div className="
        
        
        flex
        items-center
        gap-4
      ">

        {/* Previous */}
        <button
          onClick={() =>
            current > 0 && goToPage(current - 1)
          }
          className="text-2xl"
        >
          ‹
        </button>


        {/* Dots */}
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
            `}
          />
        ))}


        {/* Next */}
        <button
          onClick={() =>
            current < items.length - 1 &&
            goToPage(current + 1)
          }
          className="text-2xl"
        >
          ›
        </button>

      </div>

      </div>

    </section>
  );
}

export default Carousel;