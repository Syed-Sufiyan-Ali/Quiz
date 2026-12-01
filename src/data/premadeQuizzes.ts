import { QUIZ_QUESTIONS, QuizQuestion } from './quizQuestions';

export type PremadeSubject =
  | 'Computer Science'
  | 'Databases & SQL'
  | 'Web Engineering'
  | 'Mathematics'
  | 'Science & Engineering';

export interface PremadeQuizPack {
  id: string;
  title: string;
  subject: PremadeSubject;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Moderate';
  description: string;
  questions: QuizQuestion[];
}

const DSA_QUESTIONS: QuizQuestion[] = [
  {
    id: 101,
    lecture: 'Data Structures & Algorithms',
    category: 'Conceptual',
    slideRef: 'Complexity · Big-O',
    question:
      'Why does binary search achieve O(log n) worst-case time complexity on a sorted array?',
    options: [
      'It checks every second element from index 0 until the target is reached.',
      'Each comparison eliminates half of the remaining search interval.',
      'It uses a hash table internally to jump straight to the key.',
      'Sorted arrays are stored in contiguous L1 cache lines regardless of size.',
    ],
    correctIndex: 1,
    hint: 'Think about how many candidate elements remain after inspecting the middle element.',
    explanation:
      'By comparing the target against the midpoint of the current bounds, binary search halves the remaining search space on every step, yielding logarithmic growth.',
  },
  {
    id: 102,
    lecture: 'Data Structures & Algorithms',
    category: 'Theory',
    slideRef: 'Linear Structures · Stack & Queue',
    question:
      'Which data structure strictly enforces Last-In, First-Out (LIFO) ordering for insertions and removals?',
    options: ['Queue', 'Min-Heap', 'Stack', 'Adjacency List'],
    correctIndex: 2,
    hint: 'Consider how function call frames are pushed and popped during execution.',
    explanation:
      'A stack pushes new items onto the top and pops the most recently added item first (LIFO), whereas a queue follows First-In, First-Out (FIFO).',
  },
  {
    id: 103,
    lecture: 'Data Structures & Algorithms',
    category: 'Scenario-Based',
    slideRef: 'Graphs · Shortest Path',
    question:
      'You need to find the shortest path by edge count in an unweighted social network graph. Which traversal algorithm guarantees the fewest hops from the source node?',
    options: [
      'Depth-First Search (DFS)',
      'Breadth-First Search (BFS)',
      'Topological Sort',
      'Kruskal Minimum Spanning Tree',
    ],
    correctIndex: 1,
    hint: 'Which traversal explores all neighbors at distance k before moving to distance k + 1?',
    explanation:
      'Breadth-First Search visits vertices level by level from the starting node, so the first time it reaches a target vertex in an unweighted graph is guaranteed to use the fewest edges.',
  },
  {
    id: 104,
    lecture: 'Data Structures & Algorithms',
    category: 'Critical Thinking',
    slideRef: 'Hashing · Collisions',
    question:
      'What happens to hash table lookup performance if a poorly chosen hash function maps almost every inserted key to the same bucket?',
    options: [
      'Lookup remains strictly O(1) because buckets auto-sort in constant time.',
      'Average lookup degrades toward O(n) as keys pile up in one chain or probe sequence.',
      'The hash table automatically converts into a balanced AVL tree with O(1) insert.',
      'Collisions cause duplicate keys to overwrite unrelated memory pages.',
    ],
    correctIndex: 1,
    hint: 'If n keys land in the same bucket, how must the table search through them?',
    explanation:
      'When many keys collide into one bucket, lookups must linearly scan that bucket (or probe sequentially), degrading worst-case complexity from O(1) toward O(n).',
  },
  {
    id: 105,
    lecture: 'Data Structures & Algorithms',
    category: 'Theory',
    slideRef: 'Trees · Traversals',
    question:
      'Which tree traversal visits a Binary Search Tree (BST) so that node keys are output in sorted ascending order?',
    options: [
      'Pre-order (Root, Left, Right)',
      'In-order (Left, Root, Right)',
      'Post-order (Left, Right, Root)',
      'Level-order (Breadth-First)',
    ],
    correctIndex: 1,
    hint: 'In a BST, all keys in the left subtree are smaller than the root, and all in the right are larger.',
    explanation:
      'An in-order traversal recursively visits the entire left subtree, then the current root, then the right subtree—naturally producing ascending sorted order on a valid BST.',
  },
  {
    id: 106,
    lecture: 'Data Structures & Algorithms',
    category: 'Scenario-Based',
    slideRef: 'Sorting · Stability & Memory',
    question:
      'You are sorting 500,000 student records by Grade while preserving their original alphabetical order whenever two students share the same Grade. Which O(n log n) algorithm guarantees this without extra work?',
    options: [
      'Standard In-Place Quicksort',
      'Heapsort',
      'Merge Sort',
      'Selection Sort',
    ],
    correctIndex: 2,
    hint: 'Preserving relative order of equal keys is called sorting stability.',
    explanation:
      'Merge Sort is a stable O(n log n) sorting algorithm: when merging equal elements, taking from the left subarray first preserves original relative order.',
  },
  {
    id: 107,
    lecture: 'Data Structures & Algorithms',
    category: 'Conceptual',
    slideRef: 'Priority Queues · Heaps',
    question:
      'What is the time complexity of extracting the minimum element and restoring the heap property in a binary min-heap of n items?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    hint: 'The root is swapped with the last leaf and sifted down along at most the height of a complete binary tree.',
    explanation:
      'Replacing the root with the final element takes O(1), and sifting it down through at most log2(n) levels restores the heap invariant in O(log n) time.',
  },
  {
    id: 108,
    lecture: 'Data Structures & Algorithms',
    category: 'Critical Thinking',
    slideRef: 'Dynamic Programming',
    question:
      'Which two properties indicate that a problem is well suited for Dynamic Programming rather than pure greedy choices?',
    options: [
      'Planar graph structure and prime-numbered weights',
      'Overlapping subproblems and optimal substructure',
      'Constant space bounds and strictly unsorted inputs',
      'Single-pass streaming and zero recursion depth',
    ],
    correctIndex: 1,
    hint: 'Think about why caching results of smaller subproblems avoids exponential recomputation.',
    explanation:
      'Dynamic Programming works when an optimal solution can be built from optimal solutions to subproblems (optimal substructure) and the same subproblems recur repeatedly (overlapping subproblems).',
  },
  {
    id: 109,
    lecture: 'Data Structures & Algorithms',
    category: 'Scenario-Based',
    slideRef: 'Graphs · Dijkstra Constraint',
    question:
      'Why can Dijkstra’s shortest-path algorithm return an incorrect path if a graph contains negative edge weights?',
    options: [
      'Priority queues cannot store negative integers.',
      'Once Dijkstra marks a vertex as settled, it assumes future paths through other edges cannot lower its total distance.',
      'Negative weights force adjacency matrices to become asymmetric.',
      'Dijkstra can only run on directed acyclic graphs.',
    ],
    correctIndex: 1,
    hint: 'Dijkstra relies on path lengths never decreasing as more edges are added.',
    explanation:
      'Dijkstra greedily finalizes the closest unsettled node assuming additional edges never reduce distance. A negative edge later in the graph can invalidate that finalized distance.',
  },
  {
    id: 110,
    lecture: 'Data Structures & Algorithms',
    category: 'Theory',
    slideRef: 'Linked Lists vs Arrays',
    question:
      'Compared to a singly linked list, what is the primary advantage of a dynamic array for random index access like arr[5000]?',
    options: [
      'Dynamic arrays allow O(1) arbitrary insertions in the middle.',
      'Contiguous memory allows O(1) direct address calculation.',
      'Linked lists consume zero pointer overhead per node.',
      'Dynamic arrays never require resizing when full.',
    ],
    correctIndex: 1,
    hint: 'Consider how base_address + index * element_size computes a memory slot.',
    explanation:
      'Arrays store elements contiguously, enabling direct O(1) offset arithmetic, whereas a singly linked list must traverse nodes sequentially in O(n) time.',
  },
];

const DB_SQL_QUESTIONS: QuizQuestion[] = [
  {
    id: 201,
    lecture: 'Database Systems & SQL',
    category: 'Theory',
    slideRef: 'Normalization · 3NF',
    question:
      'What type of dependency does Third Normal Form (3NF) specifically eliminate after a relation is already in 2NF?',
    options: [
      'Repeating groups in a single cell',
      'Transitive dependencies where a non-key attribute depends on another non-key attribute',
      'All foreign key constraints between parent and child tables',
      'Composite primary keys made of two columns',
    ],
    correctIndex: 1,
    hint: 'Think of the rule: every non-key attribute must depend on the key, the whole key, and nothing but the key.',
    explanation:
      'A table in 2NF reaches 3NF by removing transitive functional dependencies so non-key columns depend directly on the candidate key rather than on another non-key column.',
  },
  {
    id: 202,
    lecture: 'Database Systems & SQL',
    category: 'Scenario-Based',
    slideRef: 'SQL Joins · LEFT JOIN',
    question:
      'You want a report listing ALL students in the Students table alongside their enrolled CourseName, including students who have not enrolled in any course yet. Which join should you write?',
    options: [
      'Students INNER JOIN Enrollments',
      'Students LEFT JOIN Enrollments',
      'Students CROSS JOIN Enrollments',
      'Students RIGHT JOIN Courses',
    ],
    correctIndex: 1,
    hint: 'You need every row from the left table preserved even when no match exists on the right.',
    explanation:
      'LEFT JOIN preserves all rows from the left table (Students) and fills unmatched right-side columns with NULL.',
  },
  {
    id: 203,
    lecture: 'Database Systems & SQL',
    category: 'Conceptual',
    slideRef: 'Transactions · ACID',
    question:
      'During a bank transfer, deducting $200 from Account A succeeds, but crediting Account B fails due to a power loss. Which ACID property ensures the deduction is rolled back so money is never lost?',
    options: ['Atomicity', 'Isolation', 'Schema Flexibility', 'Denormalization'],
    correctIndex: 0,
    hint: 'This property treats a multi-step transaction as an all-or-nothing unit.',
    explanation:
      'Atomicity guarantees that either every operation within a transaction commits completely or the entire transaction rolls back cleanly.',
  },
  {
    id: 204,
    lecture: 'Database Systems & SQL',
    category: 'Critical Thinking',
    slideRef: 'SQL Filtering · WHERE vs HAVING',
    question:
      'Why does the SQL query "SELECT dept, COUNT(*) FROM Employees WHERE COUNT(*) > 5 GROUP BY dept" raise a syntax/semantic error?',
    options: [
      'COUNT(*) cannot be used alongside GROUP BY.',
      'WHERE filters individual rows before grouping; group-level aggregate conditions belong in HAVING.',
      'GROUP BY must always appear before FROM.',
      'COUNT(*) only works on integer columns.',
    ],
    correctIndex: 1,
    hint: 'Recall the SQL logical execution order: FROM -> WHERE -> GROUP BY -> HAVING -> SELECT.',
    explanation:
      'The WHERE clause executes before GROUP BY creates groups, so aggregate functions like COUNT(*) cannot be evaluated there—HAVING filters grouped results.',
  },
  {
    id: 205,
    lecture: 'Database Systems & SQL',
    category: 'Conceptual',
    slideRef: 'Indexing Trade-offs',
    question:
      'Adding several B-Tree indexes to a heavily written table speeds up SELECT lookups, but what cost does it introduce?',
    options: [
      'SELECT queries lose transactional durability.',
      'INSERT, UPDATE, and DELETE operations become slower because each index must also be updated.',
      'Primary key uniqueness stops working.',
      'SQL joins are automatically disabled on indexed columns.',
    ],
    correctIndex: 1,
    hint: 'Think about what happens to secondary index trees whenever a row is inserted or modified.',
    explanation:
      'Indexes accelerate reads at the expense of additional storage and write overhead, because every write modifying indexed columns must update the corresponding B-Tree structures.',
  },
  {
    id: 206,
    lecture: 'Database Systems & SQL',
    category: 'Theory',
    slideRef: 'Keys & Integrity',
    question:
      'What is the core role of Referential Integrity enforced by a Foreign Key constraint?',
    options: [
      'It encrypts all rows stored on disk.',
      'It ensures a foreign key value in a child row either matches an existing parent primary/unique key or is NULL (if permitted).',
      'It converts unstructured JSON into relational tables.',
      'It guarantees that every column in a table contains distinct values.',
    ],
    correctIndex: 1,
    hint: 'Think about preventing orphaned child records pointing to non-existent parent IDs.',
    explanation:
      'Referential integrity prevents dangling references by verifying that child foreign key values exist in the referenced parent table.',
  },
  {
    id: 207,
    lecture: 'Database Systems & SQL',
    category: 'Scenario-Based',
    slideRef: 'NULL Semantics',
    question:
      'In standard SQL three-valued logic, why does "SELECT * FROM Orders WHERE shipped_date = NULL" return zero rows even when many orders have NULL shipped dates?',
    options: [
      'NULL equals 0 in SQL comparisons, not NULL.',
      'Any equality comparison (=) with NULL evaluates to UNKNOWN rather than TRUE; you must use IS NULL.',
      'SELECT * skips columns that allow NULL.',
      'shipped_date requires LIKE "%NULL%" instead.',
    ],
    correctIndex: 1,
    hint: 'NULL represents an unknown/missing value, so comparing unknown = unknown is not TRUE.',
    explanation:
      'In SQL, NULL = NULL yields UNKNOWN, which WHERE filters out. Checking for missing values requires the explicit IS NULL predicate.',
  },
  {
    id: 208,
    lecture: 'Database Systems & SQL',
    category: 'Conceptual',
    slideRef: 'Concurrency · Isolation',
    question:
      'Which concurrency anomaly occurs when Transaction T1 reads uncommitted changes made by Transaction T2, and T2 later rolls back?',
    options: ['Dirty Read', 'Deadlock', 'Full Table Scan', 'Cartesian Product'],
    correctIndex: 0,
    hint: 'T1 consumed temporary "unclean" data that never actually committed.',
    explanation:
      'A dirty read occurs when one transaction reads uncommitted modifications from another concurrent transaction that may subsequently roll back.',
  },
];

const WEB_TS_QUESTIONS: QuizQuestion[] = [
  {
    id: 301,
    lecture: 'Web Engineering & TypeScript',
    category: 'Conceptual',
    slideRef: 'JS Runtime · Event Loop',
    question:
      'In a JavaScript runtime, why does a resolved Promise callback (.then) execute before a setTimeout(fn, 0) callback queued in the same tick?',
    options: [
      'Promises run on a separate OS kernel thread with double CPU priority.',
      'Promise callbacks are placed in the Microtask Queue, which drains completely before the next Macrotask (timer) runs.',
      'setTimeout always waits at least 1000 milliseconds regardless of the delay argument.',
      'Microtasks execute during CSS painting instead of JavaScript execution.',
    ],
    correctIndex: 1,
    hint: 'Compare the Microtask Queue and the Macrotask/Task Queue in the Event Loop.',
    explanation:
      'After the call stack clears, the event loop flushes the entire Microtask Queue (Promises, queueMicrotask) before pulling the next task from the Macrotask Queue (setTimeout).',
  },
  {
    id: 302,
    lecture: 'Web Engineering & TypeScript',
    category: 'Theory',
    slideRef: 'HTTP Semantics · Methods',
    question:
      'Which HTTP status code properly indicates that a client request was well-formed syntactically, but the user lacks permission to access the requested resource despite being authenticated?',
    options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
    correctIndex: 2,
    hint: 'Distinguish "who are you?" (unauthenticated) from "we know who you are, and access is denied."',
    explanation:
      '401 means authentication is missing or invalid, whereas 403 Forbidden means the server understands the caller’s identity but refuses authorization.',
  },
  {
    id: 303,
    lecture: 'Web Engineering & TypeScript',
    category: 'Critical Thinking',
    slideRef: 'TypeScript · Type Narrowing',
    question:
      'When handling an unknown error inside a catch (err) block in TypeScript, why is "if (err instanceof Error)" safer than casting "(err as any).message"?',
    options: [
      'instanceof Error converts plain strings into HTTP responses.',
      'It narrows unknown at runtime so accessing err.message is both type-safe and prevents undefined crashes if a non-Error value was thrown.',
      'TypeScript strips instanceof checks at compile time.',
      'catch blocks in JavaScript can only throw Error instances.',
    ],
    correctIndex: 1,
    hint: 'In JavaScript, code can throw a string, number, or null—not just Error objects.',
    explanation:
      'Because any value can be thrown in JS, narrowing unknown via instanceof Error verifies at runtime that .message safely exists.',
  },
  {
    id: 304,
    lecture: 'Web Engineering & TypeScript',
    category: 'Scenario-Based',
    slideRef: 'React · Hook Rules & Keys',
    question:
      'A list of editable student rows uses the array index as the React key prop. When a new student is prepended to index 0, typed input text shifts to the wrong student. Why?',
    options: [
      'React ignores key props on HTML input elements.',
      'Using array index as key causes React to reuse existing component state by position rather than matching each student’s stable unique ID.',
      'Prepending elements triggers strict CORS blocking.',
      'Array indexes must start at 1 in JSX.',
    ],
    correctIndex: 1,
    hint: 'Key tells React which item corresponds to which component instance across re-renders.',
    explanation:
      'When index 0 shifts to a different student, keeping key={0} tricks React into preserving the old row’s DOM/state at index 0. Using a stable unique ID solves this.',
  },
  {
    id: 305,
    lecture: 'Web Engineering & TypeScript',
    category: 'Conceptual',
    slideRef: 'Web Security · XSS',
    question:
      'Why does escaping HTML characters (<, >, &, ", \') or using framework text bindings prevent Cross-Site Scripting (XSS)?',
    options: [
      'It prevents browsers from interpreting untrusted user input as executable HTML or script tags.',
      'It compresses payload size over HTTPS.',
      'It blocks SQL injection inside PostgreSQL.',
      'It automatically rotates OAuth refresh tokens.',
    ],
    correctIndex: 0,
    hint: 'Think about what happens when user input containing <script> is rendered as raw HTML vs plain text.',
    explanation:
      'Escaping special HTML characters ensures the browser treats user-supplied text strictly as literal character data rather than executable markup or scripts.',
  },
  {
    id: 306,
    lecture: 'Web Engineering & TypeScript',
    category: 'Theory',
    slideRef: 'CSS Layout · Grid vs Flexbox',
    question:
      'When is CSS Grid generally a better structural fit than Flexbox?',
    options: [
      'When aligning icons and text horizontally inside a single button.',
      'When defining explicit two-dimensional layouts across both rows and columns simultaneously.',
      'When disabling responsive media queries.',
      'When animating GPU opacity transitions.',
    ],
    correctIndex: 1,
    hint: 'Flexbox excels along one axis (row OR column); Grid handles two axes together.',
    explanation:
      'CSS Grid is built for two-dimensional row-and-column track alignment, while Flexbox excels at one-dimensional distribution along a single axis.',
  },
  {
    id: 307,
    lecture: 'Web Engineering & TypeScript',
    category: 'Scenario-Based',
    slideRef: 'Async JS · Parallel Fetches',
    question:
      'You need to load user profile data and notifications concurrently from two independent endpoints. Which pattern avoids sequential waterfall latency?',
    options: [
      'Awaiting fetchProfile() and then awaiting fetchNotifications() on the next line',
      'Using Promise.all([fetchProfile(), fetchNotifications()])',
      'Wrapping both fetches inside a synchronous for-loop',
      'Disabling HTTP keep-alive headers',
    ],
    correctIndex: 1,
    hint: 'Independent async tasks can begin immediately without waiting for each other.',
    explanation:
      'Promise.all starts both requests concurrently and resolves once both settle, cutting total wait time from sum(t1 + t2) to max(t1, t2).',
  },
  {
    id: 308,
    lecture: 'Web Engineering & TypeScript',
    category: 'Conceptual',
    slideRef: 'Accessibility · Semantic HTML',
    question:
      'Why should clickable UI actions use native <button> elements rather than clickable <div> elements whenever possible?',
    options: [
      '<button> supports CSS border-radius while <div> does not.',
      'Native <button> provides built-in keyboard focusability, Enter/Space activation, and screen-reader role semantics.',
      '<div> elements cannot attach onClick listeners in React.',
      '<button> prevents network timeouts on POST calls.',
    ],
    correctIndex: 1,
    hint: 'Consider keyboard-only users navigating via Tab, Enter, and Space.',
    explanation:
      'Native <button> elements give keyboard accessibility, focus management, disabled state semantics, and assistive technology roles automatically.',
  },
];

const MATH_QUESTIONS: QuizQuestion[] = [
  {
    id: 401,
    lecture: 'Mathematics & Logic',
    category: 'Theory',
    slideRef: 'Calculus · Chain Rule',
    question: 'What is the derivative d/dx of f(x) = sin(3x²)?',
    options: ['cos(3x²)', '6x · cos(3x²)', '3x² · cos(6x)', '-6x · sin(3x²)'],
    correctIndex: 1,
    hint: 'Differentiate the outer sin(u) and multiply by the derivative of the inner u = 3x².',
    explanation:
      'By the chain rule, d/dx[sin(u)] = cos(u) · du/dx. With u = 3x², du/dx = 6x, giving 6x·cos(3x²).',
  },
  {
    id: 402,
    lecture: 'Mathematics & Logic',
    category: 'Conceptual',
    slideRef: 'Linear Algebra · Determinant',
    question:
      'If an n × n square matrix A has determinant det(A) = 0, what does this imply about the linear system Ax = b?',
    options: [
      'A has a unique inverse matrix A⁻¹.',
      'A is singular (non-invertible) and its columns are linearly dependent.',
      'All eigenvalues of A must be strictly positive.',
      'Ax = b always has exactly one unique solution.',
    ],
    correctIndex: 1,
    hint: 'Think geometrically: a zero determinant collapses volume to zero.',
    explanation:
      'A zero determinant means the matrix squashes space into a lower dimension—its columns are linearly dependent and no matrix inverse exists.',
  },
  {
    id: 403,
    lecture: 'Mathematics & Logic',
    category: 'Scenario-Based',
    slideRef: 'Probability · Independence',
    question:
      'Two fair 6-sided dice are rolled independently. What is the probability that the sum of their faces equals 7?',
    options: ['1/12', '1/6', '1/9', '5/36'],
    correctIndex: 1,
    hint: 'Count the ordered pairs (d1, d2) out of 36 total outcomes that sum to 7.',
    explanation:
      'Out of 36 equally likely pairs, 6 sum to 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). Thus P = 6/36 = 1/6.',
  },
  {
    id: 404,
    lecture: 'Mathematics & Logic',
    category: 'Critical Thinking',
    slideRef: 'Probability · Bayes’ Theorem',
    question:
      'A medical test is 99% sensitive and 95% specific, but the condition only affects 0.1% of the population. Why might a positive test result still have less than a 50% chance of true disease?',
    options: [
      'Because 99% + 95% exceeds 100%.',
      'Because the low base rate (0.1%) means false positives from the 99.9% healthy majority outnumber true positives.',
      'Because Bayes’ theorem ignores specificity.',
      'Because independent events always cancel out.',
    ],
    correctIndex: 1,
    hint: 'Compare 5% of 999 healthy people against 99% of 1 sick person.',
    explanation:
      'Base rate neglect: in 1,000 people, ~1 true case tests positive while ~50 healthy people (5% of 999) trigger false positives, making the positive predictive value under 2%.',
  },
  {
    id: 405,
    lecture: 'Mathematics & Logic',
    category: 'Theory',
    slideRef: 'Discrete Math · Combinatorics',
    question:
      'How many distinct 3-student committees can be chosen from a study group of 7 students where order does not matter?',
    options: ['21', '35', '210', '343'],
    correctIndex: 1,
    hint: 'Use the combination formula C(n, k) = n! / (k!(n - k)!).',
    explanation:
      'C(7, 3) = (7 × 6 × 5) / (3 × 2 × 1) = 35 unique committees.',
  },
  {
    id: 406,
    lecture: 'Mathematics & Logic',
    category: 'Conceptual',
    slideRef: 'Linear Algebra · Eigenvalues',
    question:
      'What does it mean geometrically when v is a non-zero eigenvector of transformation matrix A with eigenvalue λ?',
    options: [
      'Matrix A rotates v by exactly 90 degrees.',
      'Applying A scales vector v along its own line by factor λ without changing its span direction.',
      'Vector v is always orthogonal to every row of A.',
      'Eigenvalue λ equals the trace divided by the number of zeros.',
    ],
    correctIndex: 1,
    hint: 'Look at the defining equation: Av = λv.',
    explanation:
      'By Av = λv, the transformation A leaves the direction of eigenvector v invariant (or flips it if λ < 0), scaling its magnitude by λ.',
  },
  {
    id: 407,
    lecture: 'Mathematics & Logic',
    category: 'Theory',
    slideRef: 'Discrete Logic · Contrapositive',
    question:
      'Which statement is logically equivalent to the implication "If P, then Q" (P → Q)?',
    options: [
      'If Q, then P',
      'If not Q, then not P (¬Q → ¬P)',
      'If not P, then not Q',
      'P and not Q',
    ],
    correctIndex: 1,
    hint: 'Think of the contrapositive, which always shares the exact same truth table.',
    explanation:
      'The contrapositive (¬Q → ¬P) is always logically equivalent to P → Q, unlike the converse (Q → P) or inverse (¬P → ¬Q).',
  },
  {
    id: 408,
    lecture: 'Mathematics & Logic',
    category: 'Scenario-Based',
    slideRef: 'Calculus · Optimization',
    question:
      'At a point x₀ where f\'(x₀) = 0 and f\'\'(x₀) > 0 for a twice-differentiable function f, what does x₀ represent?',
    options: [
      'A local maximum',
      'A local minimum',
      'A vertical asymptote',
      'Zero slope everywhere on the domain',
    ],
    correctIndex: 1,
    hint: 'Positive second derivative means the curve is concave upward like a bowl.',
    explanation:
      'When the tangent is flat (f\'(x₀) = 0) and curvature opens upward (f\'\'(x₀) > 0), the function has a local minimum at x₀.',
  },
];

const PHYSICS_QUESTIONS: QuizQuestion[] = [
  {
    id: 501,
    lecture: 'Physics & Engineering',
    category: 'Conceptual',
    slideRef: 'Mechanics · Newton’s Laws',
    question:
      'A motorcycle accelerates smoothly on a straight level track. Which force pushes the motorcycle forward along the asphalt?',
    options: [
      'Air drag pushing against the windscreen',
      'Static friction from the road surface acting forward on the driven rear tire',
      'Centripetal force pointing vertically upward',
      'Gravitational pull acting horizontally',
    ],
    correctIndex: 1,
    hint: 'The rear tire pushes backward against the asphalt; apply Newton’s Third Law.',
    explanation:
      'As the engine spins the rear wheel, the tire tread pushes backward on the road, and static friction from the road pushes forward on the tire.',
  },
  {
    id: 502,
    lecture: 'Physics & Engineering',
    category: 'Scenario-Based',
    slideRef: 'Kinematics · Braking Distance',
    question:
      'If a vehicle’s speed doubles from 50 km/h to 100 km/h under the same maximum braking deceleration, how does its stopping distance change?',
    options: [
      'It doubles (2×)',
      'It quadruples (4×)',
      'It increases by √2×',
      'It stays identical because mass is unchanged',
    ],
    correctIndex: 1,
    hint: 'Recall kinetic energy (½mv²) or the kinematic formula v² = u² + 2as.',
    explanation:
      'Kinetic energy scales with the square of velocity (v²), so doubling speed multiplies stopping distance by 2² = 4 times under constant braking force.',
  },
  {
    id: 503,
    lecture: 'Physics & Engineering',
    category: 'Theory',
    slideRef: 'Circuits · Ohm & Power',
    question:
      'A 12 V battery drives current through a 4 Ω resistor. What current flows through the resistor and how much power is dissipated?',
    options: ['3 A and 36 W', '48 A and 12 W', '0.33 A and 4 W', '3 A and 12 W'],
    correctIndex: 0,
    hint: 'Use I = V / R and P = V × I.',
    explanation:
      'By Ohm’s Law, I = 12 V / 4 Ω = 3 A. Electrical power dissipated is P = V × I = 12 V × 3 A = 36 W.',
  },
  {
    id: 504,
    lecture: 'Physics & Engineering',
    category: 'Critical Thinking',
    slideRef: 'Thermodynamics · Second Law',
    question:
      'Why is it impossible for any real cyclic heat engine operating between two thermal reservoirs to convert 100% of absorbed heat into mechanical work?',
    options: [
      'Mass disappears during combustion.',
      'The Second Law of Thermodynamics requires rejecting some waste heat to the colder reservoir, capping efficiency below Carnot limit 1 − Tc/Th.',
      'Friction eliminates all potential energy.',
      'Heat always flows spontaneously from cold to hot.',
    ],
    correctIndex: 1,
    hint: 'Consider the Kelvin-Planck statement and Carnot efficiency η = 1 − Tc/Th.',
    explanation:
      'Because Tc > 0 K in any physical environment, the Second Law forbids 100% conversion of thermal energy to work in a cycle; entropy demands heat rejection to a sink.',
  },
  {
    id: 505,
    lecture: 'Physics & Engineering',
    category: 'Conceptual',
    slideRef: 'Rotational Dynamics · Torque',
    question:
      'Why is a longer wrench able to loosen a tight axle nut using less hand force than a stubby wrench?',
    options: [
      'Longer wrenches decrease static friction on metal threads.',
      'Torque τ = r × F sin(θ) scales proportionally with lever arm length r.',
      'Longer handles reduce gravitational mass.',
      'Momentum is conserved only on long levers.',
    ],
    correctIndex: 1,
    hint: 'Torque depends on both applied force and perpendicular distance from the pivot.',
    explanation:
      'Increasing the lever arm distance r increases the turning moment (torque) produced by the same perpendicular force F.',
  },
  {
    id: 506,
    lecture: 'Physics & Engineering',
    category: 'Theory',
    slideRef: 'Waves & Optics · Doppler',
    question:
      'As an ambulance siren approaches a stationary observer, why does its perceived pitch sound higher than when moving away?',
    options: [
      'Sound travels slower in front of the vehicle.',
      'Motion toward the listener compresses successive wavefronts, shortening apparent wavelength and raising observed frequency.',
      'Air pressure turns longitudinal waves into transverse waves.',
      'The siren’s speaker amplifies voltage with speed.',
    ],
    correctIndex: 1,
    hint: 'Frequency and wavelength are inversely related at constant wave speed in air.',
    explanation:
      'The Doppler effect compresses wavefront spacing ahead of a moving source, increasing the rate at which crests hit the listener’s ear (higher frequency).',
  },
  {
    id: 507,
    lecture: 'Physics & Engineering',
    category: 'Scenario-Based',
    slideRef: 'Circuits · Parallel Resistors',
    question:
      'When two identical 10 Ω resistors are connected in parallel across a voltage source, what is their combined equivalent resistance?',
    options: ['20 Ω', '10 Ω', '5 Ω', '2 Ω'],
    correctIndex: 2,
    hint: 'Adding a parallel branch gives current an extra pathway: 1/Req = 1/R1 + 1/R2.',
    explanation:
      '1/Req = 1/10 + 1/10 = 2/10, so Req = 5 Ω. Parallel pathways always yield less total resistance than the smallest individual branch.',
  },
  {
    id: 508,
    lecture: 'Physics & Engineering',
    category: 'Conceptual',
    slideRef: 'Conservation of Momentum',
    question:
      'In an isolated collision between two carts where external net force is zero, which quantity is ALWAYS conserved even if the collision is completely inelastic?',
    options: [
      'Total kinetic energy',
      'Total linear momentum',
      'Individual speed of the heavier cart',
      'Mechanical spring potential',
    ],
    correctIndex: 1,
    hint: 'Inelastic collisions convert kinetic energy into heat/deformation, yet one vector sum remains invariant.',
    explanation:
      'Without external impulses, total linear momentum (Σ m·v) is conserved in every collision, whereas kinetic energy is conserved only in elastic collisions.',
  },
];

export const PREMADE_QUIZ_PACKS: PremadeQuizPack[] = [
  {
    id: 'cs-dsa',
    title: 'Data Structures & Algorithms',
    subject: 'Computer Science',
    difficulty: 'Medium',
    description:
      'Big-O analysis, stacks/queues, binary search trees, hashing collisions, graph traversals (BFS/Dijkstra), and dynamic programming.',
    questions: DSA_QUESTIONS,
  },
  {
    id: 'db-sql',
    title: 'Database Systems & SQL',
    subject: 'Databases & SQL',
    difficulty: 'Medium',
    description:
      '3NF normalization, SQL JOIN semantics, WHERE vs HAVING, ACID transactions, indexing trade-offs, and NULL logic.',
    questions: DB_SQL_QUESTIONS,
  },
  {
    id: 'web-ts',
    title: 'Web Engineering & TypeScript',
    subject: 'Web Engineering',
    difficulty: 'Medium',
    description:
      'JS event loop microtasks, HTTP status semantics, TypeScript narrowing, React reconciliation keys, XSS safety, and CSS Grid.',
    questions: WEB_TS_QUESTIONS,
  },
  {
    id: 'math-core',
    title: 'Calculus, Linear Algebra & Probability',
    subject: 'Mathematics',
    difficulty: 'Medium',
    description:
      'Chain rule derivatives, determinants & eigenvectors, conditional probability, Bayes’ theorem, combinatorics, and optimization.',
    questions: MATH_QUESTIONS,
  },
  {
    id: 'sci-physics',
    title: 'Physics & Engineering Mechanics',
    subject: 'Science & Engineering',
    difficulty: 'Medium',
    description:
      'Kinematics, braking energy, Newton’s laws, Ohm’s law & circuits, thermodynamics efficiency, torque, and momentum conservation.',
    questions: PHYSICS_QUESTIONS,
  },
  {
    id: 'java-oop-gui-jdbc',
    title: 'Java OOP: GUI Programming & JDBC',
    subject: 'Computer Science',
    difficulty: 'Moderate',
    description:
      'AWT vs Swing vs JavaFX, Swing UI components, event listeners, JDBC drivers, PreparedStatement security, and SQL execution.',
    questions: QUIZ_QUESTIONS,
  },
];

export const ALL_PREMADE_QUESTIONS: (QuizQuestion & { packId: string; packTitle: string })[] =
  PREMADE_QUIZ_PACKS.flatMap((pack) =>
    pack.questions.map((q) => ({
      ...q,
      packId: pack.id,
      packTitle: pack.title,
    }))
  );
