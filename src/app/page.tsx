import { readFile } from "node:fs/promises"
import { decode } from "../presentation/model"
import { Report, InvalidDataState } from "../components/Report"
import { Workspace } from "../components/Workspace"
export default async function Page() {
  let dataset
  try {
    dataset = decode(await readFile("data/filings.json", "utf8"))
  } catch {
    dataset = null
  }
  return (
    <Workspace>
      {dataset ? (
        <Report {...dataset} />
      ) : (
        <InvalidDataState reason="The bundled file could not be read. Try a local JSON file." />
      )}
    </Workspace>
  )
}
