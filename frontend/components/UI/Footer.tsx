"use client"


import Link from "next/link";
let navs=[{link:"/",panel:"Home"},
        {link:"/map",panel:"Map"},
        {link:"/volglobe",panel:"Volume Globe"},
        {link:"/volblock",panel:"Volume Block"},
        {link:"/globe",panel:"Globe"}
    ]
export function Footer(){
    

    }
    return(
        <div className="w-full bg-sky-800 h-fit ">
            <div>
                <h2>NAVIGATION</h2>
                {navs.map(i,key)={
            <Link key={key} href={i.link}>{i.panel}</Link>

                }}
            </div>

        </div>
    )
}