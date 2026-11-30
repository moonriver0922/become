import {
  materialSegments,
  type TaskTable,
} from "../../src/domain/task-presentation";
export default function TaskMaterial({
  material,
  tables = [],
}: {
  material: string;
  tables?: TaskTable[];
}) {
  const segments = materialSegments(material);
  return (
    <>
      {tables.map((table, index) => (
        <div className="material-table" key={index}>
          <table>
            <caption>{table.caption}</caption>
            <thead>
              <tr>
                {table.columns.map((column, i) => (
                  <th key={i} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {material &&
        (segments.length > 1 ? (
          <div className="material-table">
            <table>
              <caption>已知条件</caption>
              <thead>
                <tr>
                  <th scope="col">条目</th>
                  <th scope="col">材料记录</th>
                </tr>
              </thead>
              <tbody>
                {segments.map((segment, i) => (
                  <tr key={i}>
                    <th scope="row">{i + 1}</th>
                    <td>{segment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <blockquote className="prose">{material}</blockquote>
        ))}
    </>
  );
}
