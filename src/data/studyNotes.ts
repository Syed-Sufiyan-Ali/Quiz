export interface ComparisonRow {
  feature: string;
  values: string[];
}

export const GUI_COMPARISON_HEADERS = ['Feature', 'AWT', 'Swing', 'JavaFX'];
export const GUI_COMPARISON_ROWS: ComparisonRow[] = [
  { feature: 'Type', values: ['Older GUI toolkit', 'Built on top of AWT', 'Modern GUI framework'] },
  { feature: 'Components', values: ['Basic (Button, Frame)', 'Rich (JButton, JFrame)', 'Modern (Button, Stage)'] },
  { feature: 'Appearance', values: ['Platform-dependent', 'Pluggable look & feel', 'Supports CSS styling'] },
  { feature: 'Usage', values: ['Basic GUI', 'Desktop applications', 'Modern desktop + media'] }
];

export const SWING_COMPONENTS = [
  { name: 'JFrame', purpose: 'Main window container' },
  { name: 'JPanel', purpose: 'Groups components together' },
  { name: 'JLabel', purpose: 'Displays text or an image' },
  { name: 'JButton', purpose: 'Clickable action button' },
  { name: 'JTextField', purpose: 'Single-line text input' },
  { name: 'JTextArea', purpose: 'Multi-line text input' },
  { name: 'JCheckBox', purpose: 'Multiple selections' },
  { name: 'JRadioButton', purpose: 'Single selection from options' },
  { name: 'JComboBox', purpose: 'Drop-down selection list' },
  { name: 'JOptionPane', purpose: 'Pop-up dialog boxes' }
];

export const JDBC_COMPONENTS = [
  { name: 'DriverManager', role: 'Manages JDBC drivers and opens connections via getConnection()' },
  { name: 'Connection', role: 'Active session link between Java app and database' },
  { name: 'Statement', role: 'Executes standard SQL statements via createStatement()' },
  { name: 'PreparedStatement', role: 'Executes parameterized SQL queries & helps prevent SQL injection' },
  { name: 'ResultSet', role: 'Stores tabular records returned by SELECT; navigated with next()' }
];

export const SQL_CATEGORIES = [
  { code: 'DDL', full: 'Data Definition Language', purpose: 'Creates or modifies DB structures', examples: 'CREATE, ALTER, DROP' },
  { code: 'DML', full: 'Data Manipulation Language', purpose: 'Inserts, updates, deletes records', examples: 'INSERT, UPDATE, DELETE' },
  { code: 'DQL', full: 'Data Query Language', purpose: 'Retrieves records', examples: 'SELECT' },
  { code: 'DCL', full: 'Data Control Language', purpose: 'Controls database permissions', examples: 'GRANT, REVOKE' },
  { code: 'TCL', full: 'Transaction Control Language', purpose: 'Manages transactions', examples: 'COMMIT, ROLLBACK' }
];

export const JDBC_EXEC_METHODS = [
  { method: 'executeQuery()', purpose: 'Retrieves records', returnType: 'ResultSet', commonUse: 'SELECT' },
  { method: 'executeUpdate()', purpose: 'Changes records or structure', returnType: 'int', commonUse: 'INSERT, UPDATE, DELETE' },
  { method: 'execute()', purpose: 'Executes general SQL', returnType: 'boolean', commonUse: 'Mixed / dynamic SQL' }
];
