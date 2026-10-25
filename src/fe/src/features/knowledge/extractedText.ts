// Presentation-only paragraph breaks; never guess missing words or alter source facts.
export function formatExtractedText(text: string): string {
 return text.replace(/\r\n?/g,"\n").split(/\n\s*\n/).map(block=>{
  if(block.length<280 || block.includes("\n"))return block;
  return block.replace(/(?<!\b[A-D])([.!?])\s+(?=\p{Lu})/gu,"$1\n\n")
   .replace(/;\s+(?=[A-D][.)]\s)/g,";\n\n")
   .replace(/((?:Bài|Chủ đề|Hoạt động|Hình|Bảng|Phần|Mục)\s+\d+\.)\n\n/g,"$1 ")
   .replace(/;\s+(?=\d+\s*→)/g,";\n");
 }).join("\n\n");
}
