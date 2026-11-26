"use client";
import React from "react";

export default function HomePage() {
  const [counter, setCounter] = React.useState(0);
  const [listItems, setListItems] = React.useState<
    { id: number; name: string; date: Date }[]
  >([]);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold text-green-800">Pass It On</h1>

      <p className="text-gray-600">Good things, another chapter.</p>

      <span className="rounded-full bg-green-100 px-4 py-2 text-sm text-green-800">
        Frontend application running
      </span>
      <div className="mt-4 flex gap-4">
        <span className="rounded-full bg-green-100 px-4 py-2 text-sm text-green-800">
          Counter: {counter}
        </span>
        <button
          className="rounded-full bg-green-500 px-4 py-2 text-sm text-white hover:bg-green-600"
          onClick={() => setCounter(counter + 1)}
        >
          Increment
        </button>

        <p className="text-gray-600">
          the counter number is {counter % 2 === 0 ? "even" : "odd"}
        </p>
        {counter % 2 === 0 ? (
          <span className="rounded-full bg-green-100 px-4 py-2 text-sm text-green-800">
            It's even!
          </span>
        ) : (
          <span className="rounded-full bg-red-100 px-4 py-2 text-sm text-red-800">
            It's odd!
          </span>
        )}
      </div>
      <div className="mt-4 flex gap-4">
        <button
          className="rounded-full bg-blue-500 px-4 py-2 text-sm text-white hover:bg-blue-600"
          onClick={() => {
            const newItem = {
              id: listItems.length + 1,
              name: `Item ${listItems.length + 1}`,
              date: new Date(),
            };
            setListItems([...listItems, newItem]);
          }}
        >
          Add Item
        </button>
        <ul className="list-disc pl-6">
          {listItems.length === 0 ? (
            <span className="text-gray-600">No items yet</span>
          ) : (
            listItems.map((item) => (
              <li key={item.id} className="text-gray-600">
                {item.name} - {item.date.toLocaleString()}
              </li>
            ))
          )}
        </ul>
      </div>
    </main>
  );
}
