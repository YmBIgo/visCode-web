import { convertString } from "../utils/values";

export type Tree = {
  id: string;
  name: string;
  description: string;
  files: string[];
  shas: string[];
  children: Tree[];
};

export function convertToTree(data: any): Tree {
  return {
    id: convertString(data.id) || crypto.randomUUID(),
    name: convertString(data.name),
    description: convertString(data.description),
    files: data.files.map(convertString) || [],
    shas: data.shas.map(convertString) || [],
    children: (data.children || []).map(convertToTree)
  };
}