-- ============================================================
-- Seed ReactJS Interview Questions strictly from PDF
-- Category: ReactJS (29 Questions: Part 1 [1-12] + Part 2 [1-17])
-- ============================================================

USE InterviewPrepDB;
GO

DECLARE @ReactQuestions TABLE (
    QuestionText    NVARCHAR(MAX) NOT NULL,
    Category        NVARCHAR(50)  NOT NULL,
    DifficultyLevel NVARCHAR(20)  NOT NULL,
    PracticeStatus  NVARCHAR(30)  NOT NULL,
    QuestionType    NVARCHAR(20)  NOT NULL,
    CodeSnippet     NVARCHAR(MAX) NULL,
    ExpectedOutput  NVARCHAR(MAX) NULL,
    IdealAnswer     NVARCHAR(MAX) NULL,
    Tags            NVARCHAR(255) NULL
);

INSERT INTO @ReactQuestions
    (QuestionText, Category, DifficultyLevel, PracticeStatus, QuestionType, CodeSnippet, ExpectedOutput, IdealAnswer, Tags)
VALUES
-- ─── PART 1 ───────────────────────────────────────────────────────────────
(
    N'What is React?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'function App() {
  return <h1>Hello React</h1>;
}',
    NULL,
    N'React is a JavaScript library used for building user interfaces, especially single-page applications. It follows a component-based architecture, where the UI is divided into small, reusable components. React uses a virtual DOM to efficiently update only the required part of the UI. It is developed and maintained by Meta.',
    N'React,VirtualDOM,SPA,Components'
),
(
    N'What is a Component in React?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'function Navbar() {
  return <nav>My Navbar</nav>;
}

function App() {
  return (
    <>
      <Navbar />
      <h1>Dashboard</h1>
    </>
  );
}',
    NULL,
    N'A component is a reusable piece of UI that contains its own structure and logic. Instead of writing the complete UI in one large page, we divide it into smaller components such as Navbar, Sidebar, Footer, and UserList. Components make the application easier to develop, maintain, and reuse.',
    N'React,Components,UI'
),
(
    N'What is JSX?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'const name = "Dhruv";

function App() {
  return <h1>Hello {name}</h1>;
}',
    N'Hello Dhruv',
    N'JSX stands for JavaScript XML. It is a syntax extension for JavaScript that allows us to write HTML-like code inside JavaScript. JSX makes React code easier to read and understand. React uses JSX to describe what the UI should look like.

Important: JSX looks like HTML, but it is not exactly HTML. For example, className is used instead of class.',
    N'React,JSX,Syntax'
),
(
    N'What are Props?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'function User({ name }) {
  return <h2>Hello {name}</h2>;
}

function App() {
  return <User name="Dhruv" />;
}

// Real Project Example:
<RoomCard
  roomNumber="101"
  roomType="Deluxe"
  price={2500}
/>',
    N'Hello Dhruv',
    N'Props are used to pass data from a parent component to a child component. Props are read-only, so the child component should not directly modify them. We commonly use props to pass information, data, callback functions, or UI-related values between components.',
    N'React,Props,Components'
),
(
    N'What is State?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <>
      <h1>{count}</h1>
      <button onClick={() => setCount(count + 1)}>
        Increase
      </button>
    </>
  );
}',
    N'Initial: 0 | After clicking: 1, 2, 3 ...',
    N'State is used to store dynamic data inside a React component. When state changes, React re-renders the component and updates the UI. In functional components, we commonly manage state using the useState hook. State is useful for things like form values, counters, selected items, loading status, and modal visibility.',
    N'React,State,useState'
),
(
    N'Props vs State',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    NULL,
    NULL,
    N'Props are used to pass data from a parent component to a child component, while state is used to manage dynamic data inside a component. Props are read-only and should not be modified by the child. State can be updated using a state setter such as setState or the setter returned by useState. Both props and state can cause a component to re-render when their values change.

Props:
- Parent -> Child
- Read-only
- Used to pass data
- Received from parent

State:
- Managed inside component
- Can be updated
- Used for dynamic data
- Created/managed by component',
    N'React,Props,State'
),
(
    N'What is useState?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'const [name, setName] = useState("Dhruv");

// Here:
// name -> current value
// setName -> update function
// "Dhruv" -> initial value

// Updating:
setName("Patel");',
    N'name = "Patel"',
    N'useState is a React Hook used to add state to functional components. It returns two values: the current state value and a setter function used to update that state. When we update the state using the setter function, React re-renders the component with the new value.',
    N'React,Hooks,useState'
),
(
    N'What is useEffect?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'// Runs after the initial render
useEffect(() => {
  console.log("Component loaded");
}, []);

// API Example
useEffect(() => {
  getUsers();
}, []);',
    NULL,
    N'useEffect is a React Hook used to perform side effects in a component. Side effects include API calls, timers, event listeners, subscriptions, and interacting with external systems. It runs after the component renders, and its dependency array controls when the effect should run.',
    N'React,Hooks,useEffect,SideEffects'
),
(
    N'What is the Dependency Array in useEffect?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'// Empty Array (runs after initial render)
useEffect(() => {
  console.log("Run");
}, []);

// With Dependency (runs when count changes)
useEffect(() => {
  console.log("Count changed");
}, [count]);

// Without Dependency Array (runs after every render)
useEffect(() => {
  console.log("Run");
});',
    NULL,
    N'The dependency array controls when a useEffect runs. If we pass an empty dependency array, the effect runs after the initial render. If we provide state or props in the dependency array, the effect runs again when those dependencies change. If we don''t provide a dependency array, the effect runs after every render.',
    N'React,Hooks,useEffect,DependencyArray'
),
(
    N'What is a Controlled Component?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'const [name, setName] = useState("");

<input
  value={name}
  onChange={(e) => setName(e.target.value)}
/>',
    NULL,
    N'A controlled component is a form input whose value is controlled by React state. We use useState to store the input value and update it through an event handler such as onChange. This gives React full control over the form data and makes validation and submission easier.',
    N'React,Forms,ControlledComponent,useState'
),
(
    N'What is an Uncontrolled Component?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'const inputRef = useRef();

<input ref={inputRef} />

console.log(inputRef.current.value);',
    NULL,
    N'An uncontrolled component is a form input whose value is managed by the DOM instead of React state. We commonly use useRef to access the input value when needed. It can be useful for simple forms or cases where we don''t need to track every input change in React state.',
    N'React,Forms,UncontrolledComponent,useRef'
),
(
    N'Controlled vs Uncontrolled Component',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    NULL,
    NULL,
    N'In a controlled component, the input value is managed by React state using useState. In an uncontrolled component, the input value is managed by the DOM, and we can access it using useRef. Controlled components provide more control over validation and UI behavior, while uncontrolled components can be simpler for some basic forms.',
    N'React,Forms,Controlled,Uncontrolled'
),

-- ─── PART 2 ───────────────────────────────────────────────────────────────
(
    N'What is useRef?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'import { useRef } from "react";

function App() {
  const inputRef = useRef();

  const handleClick = () => {
    inputRef.current.focus();
  };

  return (
    <>
      <input ref={inputRef} />
      <button onClick={handleClick}>
        Focus
      </button>
    </>
  );
}',
    NULL,
    N'useRef is a React Hook used to access a DOM element directly and to store a mutable value without causing a component re-render. The value is stored inside the current property. We commonly use useRef for accessing input elements, focusing an input, storing timer IDs, or keeping previous values.

Important:
useRef -> value change -> NO re-render
useState -> value change -> re-render',
    N'React,Hooks,useRef,DOM'
),
(
    N'What is Prop Drilling?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'App
  ↓ props
Component A
  ↓ props
Component B
  ↓ props
Component C
  ↓ props
Component D',
    NULL,
    N'Prop drilling is the process of passing data from a parent component to a deeply nested child component through multiple intermediate components, even when those intermediate components do not need the data. This can make the code difficult to maintain. Context API or state management libraries can be used to solve prop drilling.

If only Component D needs the data, passing it through A, B, and C is called prop drilling.',
    N'React,Props,PropDrilling'
),
(
    N'What is Context API?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'import { createContext, useContext } from "react";

const UserContext = createContext();

function App() {
  return (
    <UserContext.Provider value="Dhruv">
      <Profile />
    </UserContext.Provider>
  );
}

function Profile() {
  const user = useContext(UserContext);

  return <h1>{user}</h1>;
}',
    N'Dhruv',
    N'Context API is a React feature used to share data between multiple components without passing props manually through every level. We create a Context, provide the data using a Provider, and consume it using useContext. It is useful for shared data such as theme, authentication information, language, or user preferences.',
    N'React,ContextAPI,useContext'
),
(
    N'Context API vs Props',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    NULL,
    NULL,
    N'Props are used to pass data directly from a parent component to a child component. Context API is used when the same data needs to be accessed by multiple components at different levels. Props are suitable for simple parent-child communication, while Context helps avoid prop drilling for shared data.

Easy Memory:
Props: Parent -> Child
Context: Provider -> Any consuming component',
    N'React,ContextAPI,Props'
),
(
    N'What is React.memo?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'const User = React.memo(function User({ name }) {
  console.log("User rendered");

  return <h1>{name}</h1>;
});',
    NULL,
    N'React.memo is a performance optimization technique used to prevent unnecessary re-renders of a functional component. It memoizes the component and re-renders it when its props change. It is useful when a component receives the same props frequently and is expensive to render.

Important: React.memo mainly compares props. It does not mean the component will never re-render. If the parent re-renders but name remains the same, React can skip rendering User.',
    N'React,Performance,ReactMemo'
),
(
    N'What is useCallback?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'const handleClick = useCallback(() => {
  console.log("Clicked");
}, []);

// Real Example:
const handleDelete = useCallback((id) => {
  deleteUser(id);
}, []);',
    NULL,
    N'useCallback is a React Hook used to memoize a function. It returns the same function reference between renders until one of its dependencies changes. It is mainly useful when passing a callback to a memoized child component or when a stable function reference is required.

If this function is passed to a React.memo child, useCallback can help prevent unnecessary child re-renders caused only by a changed function reference. Without useCallback, a new function reference can be created on every render.',
    N'React,Hooks,useCallback,Performance'
),
(
    N'What is useMemo?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'const total = useMemo(() => {
  return products.reduce((sum, item) => sum + item.price, 0);
}, [products]);',
    NULL,
    N'useMemo is a React Hook used to memoize the result of an expensive calculation. React recalculates the value only when its dependencies change. It can improve performance when a calculation is expensive and the component renders frequently.',
    N'React,Hooks,useMemo,Performance'
),
(
    N'Difference Between useMemo and useCallback',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    NULL,
    NULL,
    N'useMemo memoizes a calculated value, while useCallback memoizes a function reference. We use useMemo when we want to avoid repeating an expensive calculation, and useCallback when we want to maintain the same function reference between renders.

Easy Memory:
useMemo -> remembers VALUE
useCallback -> remembers FUNCTION',
    N'React,Hooks,useMemo,useCallback'
),
(
    N'What is Virtual DOM?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'State / Props Change
  ↓
New Virtual DOM
  ↓
Compare with Previous Virtual DOM
  ↓
Find Changes
  ↓
Update Required Real DOM',
    NULL,
    N'The Virtual DOM is a lightweight JavaScript representation of the real DOM. When state or props change, React creates a new Virtual DOM tree and compares it with the previous one. React then updates only the required parts of the real DOM. This helps React efficiently update the UI.',
    N'React,VirtualDOM,Rendering'
),
(
    N'What is Re-rendering in React?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    NULL,
    NULL,
    N'Re-rendering means React executes a component again to determine what the updated UI should look like. A component can re-render when its state changes, when its parent re-renders, or when its props change. Re-rendering does not necessarily mean that the entire real DOM is updated.

Important: Component re-render != entire DOM reload. React determines what actually needs to change in the DOM.',
    N'React,Rendering,Performance'
),
(
    N'What are Lists and Keys in React?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'const users = [
  { id: 1, name: "Dhruv" },
  { id: 2, name: "Rahul" }
];

function UserList() {
  return (
    <>
      {users.map(user => (
        <div key={user.id}>
          {user.name}
        </div>
      ))}
    </>
  );
}',
    NULL,
    N'Lists are used to display multiple items from an array in the UI. When rendering a list, each item should have a unique key prop. React uses the key to identify which items were added, removed, or changed, which helps React efficiently update the UI.

Important: Avoid key={index} when a stable unique ID is available.',
    N'React,Lists,Keys,Map'
),
(
    N'What is Conditional Rendering?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'// Ternary
{isLoggedIn ? <Dashboard /> : <Login />}

// &&
{isAdmin && <AdminPanel />}',
    NULL,
    N'Conditional rendering means displaying different UI elements based on a condition. In React, we can use if, ternary operators, logical &&, or other JavaScript conditions to conditionally render components.',
    N'React,ConditionalRendering,JSX'
),
(
    N'What is React Router?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'<Routes>
  <Route path="/" element={<Home />} />
  <Route path="/users" element={<Users />} />
  <Route path="/login" element={<Login />} />
</Routes>',
    NULL,
    N'React Router is a library used to handle client-side routing in React applications. It allows us to display different components for different URLs without reloading the entire page. It is commonly used for creating navigation and multiple pages in a single-page application.',
    N'React,ReactRouter,Routing,SPA'
),
(
    N'What is Axios?',
    N'ReactJS', N'Easy', N'NotPracticed', N'Theory',
    N'// GET
axios.get("/api/users");

// POST
axios.post("/api/users", userData);',
    NULL,
    N'Axios is a JavaScript library used to communicate with backend APIs. It supports features such as automatic JSON handling, request and response interceptors, error handling, and configuration of a common base URL. In React applications, Axios is commonly used for GET, POST, PUT, and DELETE API requests.

Real Project: In my project, I used Axios to communicate with the ASP.NET Core Web API. I also used an Axios interceptor for attaching the JWT token and handling authentication-related responses.',
    N'React,Axios,API,HTTP'
),
(
    N'What is a Custom Hook?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'function useCounter() {
  const [count, setCount] = useState(0);

  const increment = () => {
    setCount(count + 1);
  };

  return {
    count,
    increment
  };
}

// Using it:
function Counter() {
  const { count, increment } = useCounter();

  return (
    <>
      <h1>{count}</h1>
      <button onClick={increment}>
        Increase
      </button>
    </>
  );
}',
    NULL,
    N'A custom Hook is a reusable JavaScript function whose name starts with use and which can use React Hooks internally. It allows us to extract and reuse common stateful logic between multiple components. Custom Hooks help keep components cleaner and avoid duplicating logic.',
    N'React,CustomHook,Hooks'
),
(
    N'What is Lazy Loading in React?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'const Dashboard = React.lazy(() =>
  import("./Dashboard")
);

// Then:
<Suspense fallback={<div>Loading...</div>}>
  <Dashboard />
</Suspense>',
    NULL,
    N'Lazy loading is a technique where a component or module is loaded only when it is required instead of loading everything at the initial application load. In React, we commonly use React.lazy() with Suspense for component-level code splitting. It can help reduce the initial JavaScript bundle size.

Real Example: Large pages such as Dashboard, Reports, or Settings can be lazy-loaded so they don''t need to be included in the initial bundle.',
    N'React,LazyLoading,Suspense,Performance'
),
(
    N'What is Pagination?',
    N'ReactJS', N'Medium', N'NotPracticed', N'Theory',
    N'Page = 1
PageSize = 10

API:
GET /api/users?page=1&pageSize=10

Next page:
GET /api/users?page=2&pageSize=10',
    NULL,
    N'Pagination is a technique used to display large amounts of data in smaller pages instead of loading all records at once. It improves performance and reduces the amount of data transferred from the backend. In a React application, we usually send the page number and page size to the backend API.

Real Project: For large datasets, I prefer server-side pagination so the backend returns only the required records instead of loading the complete table data into React.',
    N'React,Pagination,API,Performance'
);

INSERT INTO Questions
    (QuestionText, Category, DifficultyLevel, PracticeStatus, QuestionType, CodeSnippet, ExpectedOutput, IdealAnswer, Tags)
SELECT
    rq.QuestionText,
    rq.Category,
    rq.DifficultyLevel,
    rq.PracticeStatus,
    rq.QuestionType,
    rq.CodeSnippet,
    rq.ExpectedOutput,
    rq.IdealAnswer,
    rq.Tags
FROM @ReactQuestions rq
WHERE NOT EXISTS (
    SELECT 1
    FROM Questions q
    WHERE q.IsActive = 1
      AND q.Category = rq.Category
      AND q.QuestionText = rq.QuestionText
);

PRINT 'ReactJS PDF questions seeded successfully.';
GO
