import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
export function IconAction({ label, children, className="", disabled, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {label:string;children:ReactNode}){
    return <TooltipProvider delayDuration={200} skipDelayDuration={0}><Tooltip><TooltipTrigger asChild>
        <span className="inline-flex shrink-0" data-canvas-no-zoom>
            <button {...props} type="button" aria-label={label} disabled={disabled} className={"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 [&_svg]:size-4 "+className}>{children}</button>
        </span>
    </TooltipTrigger><TooltipContent side="top" data-canvas-no-zoom>{label}</TooltipContent></Tooltip></TooltipProvider>;
}
