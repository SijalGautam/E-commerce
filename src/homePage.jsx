import { NavLink } from "react-router-dom"

const category = [
    {id:0, name:"Trending Electronics Right Now", 
        item:[
            {desc:"Anime Catalogue", path:"/src/assets/Catalogue.png"},
            {desc:"Face Creame Combo", path:"/src/assets/Cosmetics.webp"},
            {desc:"Gaming Laptop", path:"/src/assets/Laptop.jpg"}
        ]
    },
    {id:1, name:"Trending Cosmetics Right Now",
        item:[
            {desc:"Anime Catalogue", path:"/src/assets/Catalogue.png"},
            {desc:"Face Creame Combo", path:"/src/assets/Cosmetics.webp"},
            {desc:"Gaming Laptop", path:"/src/assets/Laptop.jpg"}
        ]
            
        },
    {id:2, name:"Trending Furniture Right Now",
        item:[
            {desc:"Anime Catalogue", path:"/src/assets/Catalogue.png"},
            {desc:"Face Creame Combo", path:"/src/assets/Cosmetics.webp"},
            {desc:"Gaming Laptop", path:"/src/assets/Laptop.jpg"}
        ]
    }
]

function homePage() {
  return (
<>
<div className="relative mx-[112px] my-14 mt-40 rounded-2xl p-2 border-3 text-[#4d2cc4] flex flex-col gap-2">


    {
        category.map((x)=>(
            <div className="bg-[#3c206d23] p-1 rounded-2xl border-2">

        <div key={x.id} className="text-3xl  text-[#030303] bg-[#3c206d3c] p-6 rounded-2xl flex justify-between">
           <div>{x.name} </div> 

          <NavLink to= "/search">
            <div>
            <button
            className="
              p-2
              border-2
              border-[#7650ff]
              text-[#7650ff]
              shadow-[2px_4px_9px_rgba(0,0,0,0.3),_-1px_-2px_5px_rgba(0,0,0,0.3)]
              bg-white
      hover:scale-[1.03] 
      active:scale-[1]
      cursor-pointer
      text-sm
      font-semibold
      
      transition duration-150 ease-in-out
      active:translate-y-0.5
      select-none
            "
          >
            View All
          </button>
           </div>
          </NavLink>
           
        </div>

            <div className="flex my-6 justify-between">
{x.item.map((y)=>(
       
      <div className='
       p-1 m-1 box-border border-neutral-700 rounded-2xl
        w-full h-[300px]
    cursor-pointer
      bg-neutral-50

      flex flex-col gap-4

      shadow-[_0px_0px_5px_2px_rgb(0,0,0,0.3)]

      hover:scale-[1.01] group

      shadow-[_0px_0px_5px_2px_rgb(0,0,0,0.3)]

      transition duration-200 ease-out
      select-none
      overflow-clip

      
      '>
        <div className='rounded-2xl 
        shadow-[_0px_0px_3px_2px_rgb(0,0,0,0.2)]
         border-neutral-400 overflow-hidden
        h-[80%]
        
        relative
        '>
          <img src={y.path} alt="img"
          className='  min-h-[100%] overflow-hidden 
          group-hover:scale-[1.05]
          transition duration-500 ease-out
          absolute
          '
          />
          <div
          className='absolute inset-0
       
          transition-opacity duration-500 ease-out
          z-10
          h-full
          w-full
          '
          ></div>

        </div>
        <div
        className='px-2 text-[#7650ff] font-semibold '
        >
          {y.desc}
        </div>
      </div>
    
        ))}
            </div>
        


        


     </div>
        ))
    }
    <div className="m-3 flex items-center justify-center">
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
            View More
          </button>
    </div>
     

     </div>
</>
  )
}

export default homePage