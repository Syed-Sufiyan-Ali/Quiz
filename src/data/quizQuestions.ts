export type BuiltInLectureSource = 'Class 18: Java GUI' | 'Class 19: JDBC & SQL';
export type LectureSource = BuiltInLectureSource | (string & {});
export type QuestionCategory =
  | 'Conceptual'
  | 'Critical Thinking'
  | 'Theory'
  | 'Scenario-Based';

export interface QuizQuestion {
  id: number;
  lecture: LectureSource;
  category: QuestionCategory;
  slideRef: string;
  question: string;
  codeSnippet?: {
    language: 'java' | 'sql';
    code: string;
  };
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // ==========================================
  // CLASS 18: INTRODUCTION TO GUI PROGRAMMING IN JAVA (14 Questions)
  // ==========================================
  {
    id: 1,
    lecture: 'Class 18: Java GUI',
    category: 'Theory',
    slideRef: 'Slides 7–10 · CLI vs GUI',
    question:
      'Which statement best contrasts a Command-Line Interface (CLI) with a Graphical User Interface (GUI)?',
    options: [
      'CLI relies on visual components and mouse input, whereas GUI requires memorizing exact text commands.',
      'CLI is primarily keyboard-based using text commands, whereas GUI uses visual components with mouse and keyboard interaction.',
      'CLI can only run on Windows Command Prompt, whereas GUI only runs inside web browsers.',
      'CLI requires JavaFX to render output, whereas GUI uses standard System.out statements.'
    ],
    correctIndex: 1,
    hint: 'Think about how beginners interact with Calculator (GUI) versus Command Prompt or Terminal (CLI).',
    explanation:
      'A CLI requires users to know and type text commands (mostly keyboard-based, like Command Prompt), while a GUI lets users interact via buttons, windows, and text fields using both mouse and keyboard—making it easier for beginners.'
  },
  {
    id: 2,
    lecture: 'Class 18: Java GUI',
    category: 'Scenario-Based',
    slideRef: 'Slides 4–5 · AWT Example',
    question:
      'A student writes the following AWT program to display a window with a button, compiles it cleanly, and runs it—but no window appears on the screen. What essential line from the lecture example was omitted?',
    codeSnippet: {
      language: 'java',
      code: `import java.awt.*;
public class MyWindow {
  public static void main(String[] args) {
    Frame f = new Frame("My First GUI");
    Button b = new Button("Click Me");
    b.setBounds(100, 100, 100, 40);
    f.add(b);
    f.setSize(300, 300);
    f.setLayout(null);
  }
}`
    },
    options: [
      'b.setVisible(false);',
      'f.setVisible(true);',
      'Frame.showWindow();',
      'f.createButton(b);'
    ],
    correctIndex: 1,
    hint: 'Setting the window size and adding components prepares the frame in memory, but one boolean method actually renders it on screen.',
    explanation:
      'In AWT (and Swing), creating a Frame and calling setSize() does not display it automatically. You must call f.setVisible(true) to make the window visible on the screen.'
  },
  {
    id: 3,
    lecture: 'Class 18: Java GUI',
    category: 'Conceptual',
    slideRef: 'Slides 4–5 · AWT Positioning',
    question:
      'In the AWT MyWindow example, why are b.setBounds(100, 100, 100, 40) and f.setLayout(null) used together?',
    options: [
      'setLayout(null) disables automatic layout management so setBounds() can manually specify the button’s position and size.',
      'setLayout(null) deletes the button border, while setBounds() sets the Frame title.',
      'setBounds() automatically centers the Frame on the monitor, while setLayout(null) closes the window.',
      'setLayout(null) converts an AWT Frame into a Swing JFrame at coordinates (100, 100).'
    ],
    correctIndex: 0,
    hint: 'Without an active layout manager, the container does not automatically position or resize child components.',
    explanation:
      'Calling f.setLayout(null) removes the default layout manager, requiring absolute positioning. Calling b.setBounds(100, 100, 100, 40) explicitly defines the button’s x/y coordinates and width/height.'
  },
  {
    id: 4,
    lecture: 'Class 18: Java GUI',
    category: 'Conceptual',
    slideRef: 'Slides 12–13, 18 · AWT vs Swing',
    question:
      'How is Java Swing architecturally related to AWT (Abstract Window Toolkit)?',
    options: [
      'Swing completely replaces the JVM and cannot run alongside AWT packages.',
      'Swing is built on top of AWT and provides richer, more flexible components with a pluggable look and feel.',
      'AWT is built on top of Swing to support CSS styling and multimedia animations.',
      'Swing only provides non-visual database classes, whereas AWT provides visual components.'
    ],
    correctIndex: 1,
    hint: 'Swing was introduced after AWT as an enhanced layer rather than an unrelated system.',
    explanation:
      'Swing is built on top of AWT. While AWT is an older toolkit with basic, platform-dependent components, Swing offers richer components (JFrame, JTable, JPanel, etc.) and supports a pluggable look and feel.'
  },
  {
    id: 5,
    lecture: 'Class 18: Java GUI',
    category: 'Scenario-Based',
    slideRef: 'Slide 13 · Swing Components',
    question:
      'You are building a Student Registration form in Swing. You need: (1) a single-line input for Student Name, (2) a multi-line box for Home Address, and (3) mutually exclusive gender options. Which Swing components fit best?',
    options: [
      'JLabel, JTextField, and JCheckBox',
      'JTextField, JTextArea, and JRadioButton',
      'JTextArea, JPanel, and JComboBox',
      'JButton, JLabel, and JOptionPane'
    ],
    correctIndex: 1,
    hint: 'Match single-line text, multi-line text, and single-choice selection from the Swing component table.',
    explanation:
      'In Swing, JTextField accepts single-line text, JTextArea accepts multiple lines of text, and JRadioButton allows selecting an option from mutually exclusive choices.'
  },
  {
    id: 6,
    lecture: 'Class 18: Java GUI',
    category: 'Scenario-Based',
    slideRef: 'Slide 13 · Swing Selection Controls',
    question:
      'In a course enrollment window, students must be able to pick any combination of 4 optional lab workshops AND select their single academic department from a compact list of 15 departments. Which pair of Swing components is ideal?',
    options: [
      'JCheckBox for the optional labs and JComboBox for the department list',
      'JRadioButton for the optional labs and JTextArea for the department list',
      'JLabel for the optional labs and JButton for the department list',
      'JTextField for the optional labs and JFrame for the department list'
    ],
    correctIndex: 0,
    hint: 'One control supports multiple simultaneous selections; the other presents a compact drop-down list.',
    explanation:
      'JCheckBox allows multiple selections (ideal for optional workshops), while JComboBox provides a drop-down list that keeps long option lists (like 15 departments) compact.'
  },
  {
    id: 7,
    lecture: 'Class 18: Java GUI',
    category: 'Theory',
    slideRef: 'Slide 13 · Swing Containers',
    question:
      'Which Swing component is primarily used as an internal container to group related buttons, labels, and fields together inside a JFrame?',
    options: ['JLabel', 'JPanel', 'JOptionPane', 'JTextField'],
    correctIndex: 1,
    hint: 'Think of a lightweight sub-container used to organize layouts inside the main window.',
    explanation:
      'JPanel groups components together inside a window (JFrame), making it much easier to structure complex forms, button rows, and nested layouts.'
  },
  {
    id: 8,
    lecture: 'Class 18: Java GUI',
    category: 'Conceptual',
    slideRef: 'Slide 18 · AWT vs Swing vs JavaFX',
    question:
      'When comparing appearance and styling across Java’s three GUI technologies, which mapping is accurate?',
    options: [
      'AWT: CSS styling · Swing: Platform-dependent · JavaFX: Pluggable look and feel',
      'AWT: Platform-dependent · Swing: Pluggable look and feel · JavaFX: CSS styling',
      'AWT: Pluggable look and feel · Swing: CSS styling · JavaFX: Platform-dependent',
      'AWT: CSS styling · Swing: Basic CLI · JavaFX: Platform-dependent'
    ],
    correctIndex: 1,
    hint: 'Each generation added more customization—starting from native OS appearance and advancing to web-like stylesheets.',
    explanation:
      'AWT components inherit the host OS appearance (platform-dependent), Swing supports a pluggable look and feel across platforms, and JavaFX supports modern CSS styling.'
  },
  {
    id: 9,
    lecture: 'Class 18: Java GUI',
    category: 'Scenario-Based',
    slideRef: 'Slides 14, 18 · JavaFX',
    question:
      'A software team is creating a modern desktop dashboard that requires smooth animations, embedded multimedia playback, and CSS-driven visual themes. Which Java GUI technology should they choose?',
    options: [
      'AWT (Abstract Window Toolkit)',
      'JavaFX',
      'Command-Line Interface (CLI)',
      'JDBC ResultSet'
    ],
    correctIndex: 1,
    hint: 'Only one of Java’s three GUI frameworks explicitly targets modern styling, animation, and multimedia.',
    explanation:
      'JavaFX is Java’s modern desktop GUI framework designed specifically for advanced graphical interfaces, CSS styling, animation, and multimedia.'
  },
  {
    id: 10,
    lecture: 'Class 18: Java GUI',
    category: 'Theory',
    slideRef: 'Slide 18 · Framework Comparison',
    question:
      'In the comparison table of Java GUI technologies, what is the JavaFX top-level window example listed alongside AWT’s Frame and Swing’s JFrame?',
    options: ['Panel', 'Stage', 'Canvas', 'Dialog'],
    correctIndex: 1,
    hint: 'JavaFX uses theater terminology for its primary application window.',
    explanation:
      'AWT uses Frame, Swing uses JFrame, and JavaFX uses Stage (paired with components like Button) to represent the main application window.'
  },
  {
    id: 11,
    lecture: 'Class 18: Java GUI',
    category: 'Conceptual',
    slideRef: 'Slides 16, 19 · Event Handling',
    question:
      'In Java GUI Event Handling, what is the specific difference between an Event and a Listener?',
    options: [
      'An Event is the main window frame, while a Listener is the text displayed inside a JLabel.',
      'An Event is an action performed by the user, while a Listener is an object that receives and handles that event.',
      'An Event closes the database connection, while a Listener compiles the Java source file.',
      'An Event is only triggered by CLI commands, while a Listener only tracks mouse movement.'
    ],
    correctIndex: 1,
    hint: 'One represents what happened (e.g., button click); the other is the code object waiting to respond to it.',
    explanation:
      'An Event is a user action (such as clicking a button, moving the mouse, pressing a key, or selecting a checkbox). A Listener is an object registered to receive and respond to those events.'
  },
  {
    id: 12,
    lecture: 'Class 18: Java GUI',
    category: 'Scenario-Based',
    slideRef: 'Slides 16, 19 · Dialog Boxes',
    question:
      'After a user enters a valid username and password and clicks "Login", the app needs to pop up a small alert window displaying "login successful" with an "OK" button. Which Swing class is built for this?',
    options: ['JPanel', 'JTextField', 'JOptionPane', 'JComboBox'],
    correctIndex: 2,
    hint: 'Look at the top title bar of the pop-up dialog screenshot on Slide 16 and the final row of Slide 19.',
    explanation:
      'JOptionPane is Swing’s standard utility class for displaying pop-up dialog boxes such as confirmation, message, and input alerts.'
  },
  {
    id: 13,
    lecture: 'Class 18: Java GUI',
    category: 'Conceptual',
    slideRef: 'Slides 12–13 · Component Capabilities',
    question:
      'How does Swing’s JLabel improve upon basic text display compared to simple command-line output?',
    options: [
      'JLabel can display both text and images inside a GUI container.',
      'JLabel automatically executes SQL SELECT queries on MySQL.',
      'JLabel acts as a drop-down menu for selecting multiple checkboxes.',
      'JLabel replaces the need for JFrame by creating its own operating system window.'
    ],
    correctIndex: 0,
    hint: 'Check the "Purpose" column for JLabel on Slide 13.',
    explanation:
      'JLabel is a Swing component used to display non-editable text or an image (or both) inside containers like JFrame or JPanel.'
  },
  {
    id: 14,
    lecture: 'Class 18: Java GUI',
    category: 'Theory',
    slideRef: 'Slide 17 · Advantages of GUI',
    question:
      'Why do desktop applications like Student Management Systems and Notepad rely on GUI programming rather than CLI?',
    options: [
      'GUI eliminates the need for users to remember commands and provides an intuitive visual interface supporting mouse and keyboard.',
      'GUI programs never require event handling or user input validation.',
      'GUI applications run without an operating system or JVM.',
      'GUI replaces databases by storing all student records permanently inside JButton objects.'
    ],
    correctIndex: 0,
    hint: 'Focus on usability, command recall, and dual input devices.',
    explanation:
      'GUI programming makes software user-friendly and attractive, reduces the need to memorize text commands, and supports both mouse and keyboard interaction for desktop systems.'
  },

  // ==========================================
  // CLASS 19: IMPLEMENTING JDBC & SQL IN JAVA (14 Questions)
  // ==========================================
  {
    id: 15,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Theory',
    slideRef: 'Slides 2, 5 · JDBC Definition',
    question:
      'What does JDBC stand for, and what is its core responsibility in a Java application?',
    options: [
      'Java Data Bytecode Compiler; it converts Java classes into SQL tables.',
      'Java Database Connectivity; it is a Java API that lets Java apps connect to databases, run SQL queries, and process records.',
      'Java Desktop Control; it renders Swing buttons and dialog boxes on screen.',
      'Java Driver Cache; it replaces relational databases with in-memory arrays.'
    ],
    correctIndex: 1,
    hint: 'JDBC bridges Java programs and relational database management systems.',
    explanation:
      'JDBC stands for Java Database Connectivity. It is a standard Java API that allows Java applications to connect with databases, execute SQL queries, retrieve data, and update records.'
  },
  {
    id: 16,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Conceptual',
    slideRef: 'Slides 4, 8–9, 13 · JDBC Architecture',
    question:
      'In the JDBC workflow (Java Application → JDBC API → JDBC Driver → Database), why is a JDBC Driver needed?',
    options: [
      'The JDBC Driver translates JDBC API calls into communication understood by a specific DBMS like MySQL or Oracle.',
      'The JDBC Driver builds the graphical login screen before SQL queries run.',
      'The JDBC Driver writes Java source code automatically whenever a table changes.',
      'The JDBC Driver removes the need to install or configure any database server.'
    ],
    correctIndex: 0,
    hint: 'Java code stays the same via the JDBC API, while different databases speak different network protocols.',
    explanation:
      'The JDBC API provides a uniform Java interface, while the database-specific JDBC Driver handles the actual low-level communication with the target DBMS (MySQL, PostgreSQL, Oracle, etc.).'
  },
  {
    id: 17,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Conceptual',
    slideRef: 'Slides 10–11 · DriverManager vs Connection',
    question:
      'How do the roles of DriverManager and Connection differ when connecting to MySQL?',
    options: [
      'DriverManager executes SELECT queries, whereas Connection stores the returned rows.',
      'DriverManager manages JDBC drivers and establishes the connection, whereas Connection represents the active session with the database.',
      'Connection installs the MySQL server, whereas DriverManager closes ResultSet objects.',
      'DriverManager and Connection are identical aliases for the Statement interface.'
    ],
    correctIndex: 1,
    hint: 'One acts like the factory/manager that opens the link; the other IS the live link.',
    explanation:
      'DriverManager manages registered JDBC drivers and establishes a database link (via getConnection()), while the Connection object represents that active session between the Java app and the database.'
  },
  {
    id: 18,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Scenario-Based',
    slideRef: 'Slides 10–11, 13 · PreparedStatement',
    question:
      'A university portal searches student records using a registration number typed by the user into a JTextField. Why should the developer use PreparedStatement instead of Statement?',
    options: [
      'PreparedStatement automatically draws a Swing JTable in the GUI.',
      'PreparedStatement executes parameterized SQL queries and helps prevent SQL injection when values are supplied via parameters.',
      'Statement cannot execute SELECT queries on MySQL databases.',
      'PreparedStatement eliminates the need to establish a Connection first.'
    ],
    correctIndex: 1,
    hint: 'User input concatenated directly into SQL strings creates a major security risk.',
    explanation:
      'PreparedStatement executes parameterized SQL statements (using placeholders for values), which improves security by helping prevent SQL injection attacks when handling user-supplied values.'
  },
  {
    id: 19,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Theory',
    slideRef: 'Slide 12 · 8 Steps of JDBC',
    question:
      'In the standard 8-step JDBC implementation sequence, what is the correct order of steps immediately after importing JDBC packages (Step 3)?',
    options: [
      'Execute SQL queries → Establish connection → Create Statement → Close resources',
      'Establish connection → Create Statement or PreparedStatement → Execute SQL queries → Process results',
      'Process results → Create Statement → Establish connection → Execute SQL queries',
      'Close resources → Establish connection → Execute SQL queries → Process results'
    ],
    correctIndex: 1,
    hint: 'You cannot create a statement before opening a connection, nor process results before executing a query.',
    explanation:
      'After (1) configuring the DB, (2) adding the driver, and (3) importing JDBC packages, you (4) establish a connection, (5) create a Statement/PreparedStatement, (6) execute SQL queries, (7) process results, and (8) close resources.'
  },
  {
    id: 20,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Scenario-Based',
    slideRef: 'Slides 7, 10–11, 14 · ResultSet & next()',
    question:
      'A developer runs "SELECT * FROM students;" (returning 5 student rows) and receives a ResultSet named rs. Why must the code call rs.next() inside a while loop before reading column values?',
    codeSnippet: {
      language: 'java',
      code: `ResultSet rs = stmt.executeQuery("SELECT * FROM students");
while (rs.next()) {
  System.out.println(rs.getString("name"));
}`
    },
    options: [
      'rs.next() opens a brand-new MySQL database connection for every row.',
      'rs.next() moves the ResultSet cursor forward to the next record and returns false when no more rows remain.',
      'rs.next() deletes the current row after printing it to the console.',
      'rs.next() commits a SQL transaction automatically after each SELECT.'
    ],
    correctIndex: 1,
    hint: 'ResultSet starts positioned before the first row; it needs a method to advance row by row.',
    explanation:
      'ResultSet stores the tabular records returned by a SELECT query. Calling next() advances the cursor to the next row (starting with the first row) so Java can safely read each record.'
  },
  {
    id: 21,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Theory',
    slideRef: 'Slide 14 · Important JDBC Methods',
    question:
      'Which pair of JDBC methods correctly matches creating a regular Statement versus creating a parameterized PreparedStatement from a Connection object?',
    options: [
      'getStatement() and buildPreparedStatement()',
      'createStatement() and prepareStatement()',
      'executeStatement() and executeUpdate()',
      'newStatement() and nextStatement()'
    ],
    correctIndex: 1,
    hint: 'Notice the subtle spelling difference: "create..." vs "prepare...".',
    explanation:
      'On a Connection object, createStatement() creates a basic Statement, whereas prepareStatement(sql) creates a parameterized PreparedStatement.'
  },
  {
    id: 22,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Scenario-Based',
    slideRef: 'Slides 14, 18 · executeUpdate()',
    question:
      'In a Student Management System, an admin clicks "Update Semester" to run an UPDATE SQL command on MySQL. Which JDBC method should execute this statement, and what type does it return?',
    options: [
      'executeQuery(), returning a ResultSet of updated rows',
      'executeUpdate(), returning an int representing the number of affected rows',
      'execute(), returning a String confirmation message',
      'getConnection(), returning a boolean status flag'
    ],
    correctIndex: 1,
    hint: 'INSERT, UPDATE, and DELETE do not return a table of records—they return a row count.',
    explanation:
      'executeUpdate() is used for INSERT, UPDATE, DELETE (and DDL structure changes), and it returns an int indicating how many records were modified.'
  },
  {
    id: 23,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Conceptual',
    slideRef: 'Slide 18 · Query Execution Methods',
    question:
      'Which option accurately lists the return types of executeQuery(), executeUpdate(), and execute() in order?',
    options: [
      'boolean, ResultSet, int',
      'ResultSet, int, boolean',
      'int, boolean, ResultSet',
      'ResultSet, boolean, void'
    ],
    correctIndex: 1,
    hint: 'SELECT returns data rows; DML returns row count; general execution returns true/false.',
    explanation:
      'executeQuery() returns a ResultSet (for SELECT), executeUpdate() returns an int (for INSERT/UPDATE/DELETE), and execute() returns a boolean (for general SQL statements).'
  },
  {
    id: 24,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Scenario-Based',
    slideRef: 'Slides 14, 18 · Choosing Execution Method',
    question:
      'A junior developer writes the following line to remove a graduated student from MySQL, causing a runtime SQL exception. What is the conceptual mistake?',
    codeSnippet: {
      language: 'java',
      code: `stmt.executeQuery("DELETE FROM students WHERE id = 5");`
    },
    options: [
      'DELETE statements require executeUpdate() (or execute()) because executeQuery() is strictly for SELECT queries that produce a ResultSet.',
      'DELETE statements are DQL commands and must use rs.next() inside the SQL string.',
      'MySQL does not support DELETE queries through JDBC.',
      'The WHERE clause is invalid inside Java Strings.'
    ],
    correctIndex: 0,
    hint: 'Does a DELETE command return a ResultSet table of records?',
    explanation:
      'executeQuery() expects a SELECT query that returns a ResultSet. Because DELETE modifies records without returning a ResultSet, executeUpdate() must be used instead.'
  },
  {
    id: 25,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Theory',
    slideRef: 'Slide 17 · SQL Statement Categories',
    question:
      'Which SQL category includes CREATE, ALTER, and DROP, and what is its purpose?',
    options: [
      'DML (Data Manipulation Language) — inserts and updates individual rows',
      'DDL (Data Definition Language) — creates or modifies database structures',
      'DCL (Data Control Language) — manages transaction rollbacks',
      'DQL (Data Query Language) — grants user permissions'
    ],
    correctIndex: 1,
    hint: 'Think "Definition" for defining or altering table schemas.',
    explanation:
      'DDL stands for Data Definition Language. Commands like CREATE, ALTER, and DROP create, modify, or remove database structures such as tables.'
  },
  {
    id: 26,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Scenario-Based',
    slideRef: 'Slide 17 · DCL & TCL',
    question:
      'A university DBA runs GRANT to give a registrar read-only access to the students table, and later runs ROLLBACK after an error occurs midway through a fee-update batch. Which SQL categories were used?',
    options: [
      'DDL for GRANT and DML for ROLLBACK',
      'DCL for GRANT and TCL for ROLLBACK',
      'DQL for GRANT and DDL for ROLLBACK',
      'TCL for GRANT and DCL for ROLLBACK'
    ],
    correctIndex: 1,
    hint: 'One controls permissions (Control) and the other manages atomic transactions (Transaction).',
    explanation:
      'GRANT and REVOKE belong to DCL (Data Control Language, controlling permissions), while COMMIT and ROLLBACK belong to TCL (Transaction Control Language, managing transactions).'
  },
  {
    id: 27,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Conceptual',
    slideRef: 'Slide 17 · DML vs DQL',
    question:
      'How does DML (Data Manipulation Language) differ from DQL (Data Query Language) in SQL?',
    options: [
      'DML modifies table schemas (CREATE, DROP), while DQL grants permissions (GRANT).',
      'DML inserts, updates, and deletes records (INSERT, UPDATE, DELETE), while DQL retrieves records (SELECT).',
      'DML manages transactions (COMMIT), while DQL closes database connections.',
      'DML is used exclusively in Swing, while DQL is used exclusively in AWT.'
    ],
    correctIndex: 1,
    hint: 'Manipulation changes row data; Query reads row data.',
    explanation:
      'DML (INSERT, UPDATE, DELETE) manipulates stored records, whereas DQL (SELECT) queries and retrieves records without modifying them.'
  },
  {
    id: 28,
    lecture: 'Class 19: JDBC & SQL',
    category: 'Scenario-Based',
    slideRef: 'Slides 12, 14 · Resource Management',
    question:
      'Your Java application successfully connects via DriverManager.getConnection(), executes a query, and displays all 5 students from MySQL. What is the final step in the JDBC lifecycle to avoid leaking database connections?',
    options: [
      'Call close() on database resources (ResultSet, Statement, and Connection).',
      'Call setVisible(false) on the DriverManager.',
      'Execute a DROP TABLE command to clear memory.',
      'Call next() one additional time until an exception clears the cache.'
    ],
    correctIndex: 0,
    hint: 'Check Step 8 on Slide 12 and the last row of the Important JDBC Methods table on Slide 14.',
    explanation:
      'Step 8 of implementing JDBC is closing database resources using close(). Properly closing ResultSet, Statement, and Connection frees memory and database server connections.'
  }
];
