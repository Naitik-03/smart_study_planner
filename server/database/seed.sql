-- Synthetic demo data only (demo login: demo@smartplanner.dev / DemoPass123!).
DELETE FROM users WHERE email = 'demo@smartplanner.dev';

INSERT INTO users (name, email, password_hash, timezone, xp)
VALUES (
  'Aarav Demo',
  'demo@smartplanner.dev',
  '$2b$10$UZLxinZomwI1I9.Gf2syo.weWLN5J.tRlQ2JkiMQUfbTgadJBVTRq',
  'UTC',
  130
);

SET @demo_user_id = LAST_INSERT_ID();

INSERT INTO streaks (user_id, current_count, best_count, last_active_on, freezes_left, freeze_reset_at)
VALUES (
  @demo_user_id,
  4,
  6,
  CURDATE(),
  1,
  DATE_SUB(CURDATE(), INTERVAL 2 DAY)
);

INSERT INTO user_badges (user_id, badge_code)
VALUES (@demo_user_id, 'STREAK_3');

INSERT INTO exams (user_id, title, exam_date, goal, daily_minutes)
VALUES (
  @demo_user_id,
  'CS Finals & Technical Prep',
  DATE_ADD(CURDATE(), INTERVAL 21 DAY),
  'Master weak algorithm topics and finish 2 spaced revision cycles',
  150
);

SET @demo_exam_id = LAST_INSERT_ID();

INSERT INTO subjects (exam_id, name, is_weak) VALUES (@demo_exam_id, 'Algorithms', 1);
SET @sub_algo_id = LAST_INSERT_ID();

INSERT INTO subjects (exam_id, name, is_weak) VALUES (@demo_exam_id, 'Operating Systems', 1);
SET @sub_os_id = LAST_INSERT_ID();

INSERT INTO subjects (exam_id, name, is_weak) VALUES (@demo_exam_id, 'Databases', 0);
SET @sub_dbms_id = LAST_INSERT_ID();

INSERT INTO topics (subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status)
VALUES (@sub_algo_id, 'Dynamic Programming', 5, 120, 60, 2, 0, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'in_progress');
SET @t_dp_id = LAST_INSERT_ID();

INSERT INTO topics (subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status)
VALUES (@sub_algo_id, 'Shortest Paths & MST', 4, 90, 90, 4, 1, 0, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'completed');
SET @t_graph_id = LAST_INSERT_ID();

INSERT INTO topics (subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status)
VALUES (@sub_os_id, 'Virtual Memory & Paging', 5, 90, 30, 2, 0, 0, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'in_progress');
SET @t_os_id = LAST_INSERT_ID();

INSERT INTO topics (subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status)
VALUES (@sub_os_id, 'Deadlocks & Synchronization', 4, 60, 0, 3, 0, 0, NULL, 'pending');
SET @t_deadlock_id = LAST_INSERT_ID();

INSERT INTO topics (subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status)
VALUES (@sub_dbms_id, 'B+ Trees & Indexing', 4, 90, 90, 5, 2, 0, CURDATE(), 'completed');
SET @t_btree_id = LAST_INSERT_ID();

INSERT INTO topics (subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status)
VALUES (@sub_dbms_id, 'Transactions & Isolation Levels', 3, 60, 0, 3, 0, 0, NULL, 'pending');
SET @t_tx_id = LAST_INSERT_ID();

INSERT INTO schedule_tasks (exam_id, topic_id, task_date, task_type, minutes, status) VALUES
  (@demo_exam_id, @t_dp_id, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'study', 30, 'missed'),
  (@demo_exam_id, @t_os_id, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'study', 30, 'done'),
  (@demo_exam_id, @t_dp_id, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'study', 30, 'done'),
  (@demo_exam_id, @t_dp_id, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'study', 30, 'done'),
  (@demo_exam_id, @t_graph_id, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'study', 30, 'done'),
  (@demo_exam_id, @t_graph_id, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'study', 30, 'done'),
  (@demo_exam_id, @t_graph_id, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'study', 30, 'done'),
  (@demo_exam_id, @t_btree_id, CURDATE(), 'study', 30, 'done'),
  (@demo_exam_id, @t_dp_id, CURDATE(), 'revision', 30, 'pending'),
  (@demo_exam_id, @t_os_id, CURDATE(), 'study', 30, 'pending'),
  (@demo_exam_id, @t_deadlock_id, DATE_ADD(CURDATE(), INTERVAL 1 DAY), 'study', 30, 'pending'),
  (@demo_exam_id, @t_tx_id, DATE_ADD(CURDATE(), INTERVAL 1 DAY), 'study', 30, 'pending');

INSERT INTO confidence_logs (topic_id, rating) VALUES
  (@t_dp_id, 2),
  (@t_graph_id, 4),
  (@t_btree_id, 5);

INSERT INTO pomodoro_sessions (user_id, task_id, started_at, ended_at, minutes) VALUES
  (@demo_user_id, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 2 DAY), INTERVAL 25 MINUTE), 25),
  (@demo_user_id, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 1 DAY), INTERVAL 25 MINUTE), 25);

INSERT INTO study_rooms (owner_id, name, join_code)
VALUES (@demo_user_id, 'Algorithms Focus Sprint', 'ALGOS27');

SET @demo_room_id = LAST_INSERT_ID();

INSERT INTO room_members (room_id, user_id)
VALUES (@demo_room_id, @demo_user_id);
