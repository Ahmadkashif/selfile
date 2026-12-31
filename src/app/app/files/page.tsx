import type { Metadata } from "next";
import { product } from "@config";
import { Do, UploadForm } from "@/client/account-forms";
import { fileInUse, listFiles } from "@/server/files";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Files" };

export default async function Page() {
  const ws = await pageWorkspace();
  const files = listFiles(ws.id);
  return (
    <>
      <h1>Files</h1>
      <p style={{ margin: ".5rem 0 1.5rem" }}>Blank court forms are kept here, and any other paper you want beside your jobs. Only your workspace can open them. Please don&apos;t add a customer&apos;s identity papers unless you need them.</p>
      <div className="panel" style={{ maxWidth: "30rem" }}><UploadForm accept={product.uploads.types.join(",")} /></div>
      {files.length === 0 && <p style={{ marginTop: "1.5rem" }}>No files yet. Add a PDF or a picture, up to {product.uploads.maxMb} MB.</p>}
      <ul style={{ marginTop: "1.5rem", maxWidth: "46rem" }}>{files.map((f) => <li key={f.id} className="paper-line"><a href={`/api/files/${f.id}`}>{f.name}</a> {fileInUse(ws.id, f.id) ? <small className="soft">In use as a blank form</small> : <Do path={`/api/files/${f.id}`} method="DELETE" confirm={`Delete ${f.name}?`}>Delete</Do>}</li>)}</ul>
    </>
  );
}
