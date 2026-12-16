-- Installation sur une base MariaDB vide deja selectionnee (utf8mb4).
-- Aucun compte, PDF ou resultat ici. Le peuplement dev facultatif est decrit dans DEMO.md.
-- Un quiz appartient a un etudiant. selected_answer_index reste NULL avant soumission.
-- uk_result_quiz interdit deux corrections du meme quiz.
SET NAMES utf8mb4;
CREATE TABLE `users` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `email` varchar(254) NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `password` varchar(60) NOT NULL,
  `role` enum('STUDENT','TEACHER') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `courses` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `description` text NOT NULL,
  `extracted_content` longtext DEFAULT NULL,
  `pdf_path` varchar(40) DEFAULT NULL,
  `subject` varchar(100) NOT NULL,
  `title` varchar(180) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `teacher_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKt4ba5fab1x56tmt4nsypv5lm5` (`teacher_id`),
  CONSTRAINT `FKt4ba5fab1x56tmt4nsypv5lm5` FOREIGN KEY (`teacher_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `quizzes` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `title` varchar(180) NOT NULL,
  `course_id` bigint(20) NOT NULL,
  `student_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKpxdnhxeppxx606nhyjtjyharp` (`course_id`),
  KEY `FKby87fnnlahg38phg18l8itu0w` (`student_id`),
  CONSTRAINT `FKby87fnnlahg38phg18l8itu0w` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKpxdnhxeppxx606nhyjtjyharp` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `questions` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `correct_answer_index` int(11) NOT NULL,
  `selected_answer_index` int(11) DEFAULT NULL,
  `explanation` text NOT NULL,
  `optiona` varchar(1000) NOT NULL,
  `optionb` varchar(1000) NOT NULL,
  `optionc` varchar(1000) NOT NULL,
  `optiond` varchar(1000) NOT NULL,
  `statement` text NOT NULL,
  `quiz_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKn3gvco4b0kewxc0bywf1igfms` (`quiz_id`),
  CONSTRAINT `FKn3gvco4b0kewxc0bywf1igfms` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`correct_answer_index` between 0 and 3),
  CONSTRAINT `ck_selected_answer` CHECK (`selected_answer_index` between 0 and 3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `quiz_results` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `completed_at` datetime(6) NOT NULL,
  `correct_answers` int(11) NOT NULL,
  `score` decimal(5,2) NOT NULL,
  `total_questions` int(11) NOT NULL,
  `quiz_id` bigint(20) NOT NULL,
  `student_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_result_quiz` (`quiz_id`),
  KEY `FK27oneimg9j5b0vocr7n1ky2uq` (`student_id`),
  CONSTRAINT `FK27oneimg9j5b0vocr7n1ky2uq` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKmmvfwhutqbn5u6n25e4405pw9` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`score` between 0 and 100 and `total_questions` > 0 and `correct_answers` between 0 and `total_questions`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
