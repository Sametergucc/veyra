import {Assistant} from "@/components/intelligence";
export const metadata={title:"AI Assistant"};export const dynamic="force-dynamic";
export default function Page(){return <><h1>Research assistant</h1><Assistant configured={Boolean(process.env.AI_API_KEY)}/></>;}

