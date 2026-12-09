import { convertNumber, convertString } from "../utils/values";

export type GroupResult = {
  id: string;
  name: string;
  description: string;
  startIndex: number;
  endIndex: number;
  children: string[];
}

export function convertToGroupResult(data: any): GroupResult {
  return {
    id: convertString(data.id),
    name: convertString(data.name),
    description:convertString(data.description),
    startIndex: convertNumber(data.startIndex),
    endIndex: convertNumber(data.endIndex),
    children: data.children?.map(convertString) ?? [],
  }
}