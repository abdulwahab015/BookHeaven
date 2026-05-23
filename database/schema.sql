-- online bookstore & review hub
-- deliverable ii: fixed schema + dql queries + views


use master;
go

if exists (select name from sys.databases where name = 'bookstore_db')
    drop database bookstore_db;
go

create database bookstore_db;
go

use bookstore_db;
go

-- schema

-- roles
create table roles (
    role_id   int identity(1,1) primary key,
    role_name varchar(50) not null unique
);
go

-- users
create table users (
    user_id    int identity(1,1) primary key,
    role_id    int not null default 2,
    name       varchar(100) not null,
    email      varchar(150) not null unique,
    password   varchar(255) not null,
    phone      varchar(20),
    address    varchar(500),
    created_at datetime default getdate(),
    constraint fk_users_role foreign key (role_id) references roles(role_id)
);
go

-- genres
create table genres (
    genre_id   int identity(1,1) primary key,
    genre_name varchar(100) not null unique
);
go

-- authors
create table authors (
    author_id   int identity(1,1) primary key,
    author_name varchar(150) not null,
    bio         varchar(max)
);
go

-- books
create table books (
    book_id     int identity(1,1) primary key,
    title       varchar(255) not null,
    author_id   int not null,
    genre_id    int not null,
    price       decimal(10,2) not null,
    stock       int not null default 0,
    description varchar(max),
    cover_url   varchar(500),
    created_at  datetime default getdate(),
    constraint fk_books_author foreign key (author_id) references authors(author_id),
    constraint fk_books_genre  foreign key (genre_id)  references genres(genre_id)
);
go

-- wallets 
create table wallets (
    wallet_id  int identity(1,1) primary key,
    user_id    int not null unique,
    balance    decimal(10,2) not null default 0.00,
    updated_at datetime default getdate(),
    constraint fk_wallets_user foreign key (user_id) references users(user_id)
);
go

-- wallet transactions
create table wallet_transactions (
    txn_id      int identity(1,1) primary key,
    wallet_id   int not null,
    amount      decimal(10,2) not null,
    txn_type    varchar(10) not null check (txn_type in ('credit', 'debit')),
    description varchar(255),
    created_at  datetime default getdate(),
    constraint fk_wtxn_wallet foreign key (wallet_id) references wallets(wallet_id)
);
go

-- discounts 
create table discounts (
    discount_id  int identity(1,1) primary key,
    code         varchar(50) not null unique,
    discount_pct decimal(5,2) not null,
    max_uses     int default null,
    used_count   int default 0,
    valid_from   date,
    valid_until  date,
    is_active    bit default 1
);
go

-- shopping cart
create table cart (
    cart_id  int identity(1,1) primary key,
    user_id  int not null,
    book_id  int not null,
    quantity int not null default 1,
    added_at datetime default getdate(),
    constraint uq_cart_item unique (user_id, book_id),
    constraint fk_cart_user foreign key (user_id) references users(user_id),
    constraint fk_cart_book foreign key (book_id) references books(book_id)
);
go

-- orders
create table orders (
    order_id     int identity(1,1) primary key,
    user_id      int not null,
    discount_id  int default null,
    total_amount decimal(10,2) not null,
    status       varchar(20) not null default 'Pending'
                 check (status in ('Pending', 'Processing', 'Completed', 'Cancelled')),
    ordered_at   datetime default getdate(),
    constraint fk_orders_user     foreign key (user_id)     references users(user_id),
    constraint fk_orders_discount foreign key (discount_id) references discounts(discount_id)
);
go

-- order items
create table order_items (
    item_id    int identity(1,1) primary key,
    order_id   int not null,
    book_id    int not null,
    quantity   int not null,
    unit_price decimal(10,2) not null,
    constraint fk_oi_order foreign key (order_id) references orders(order_id),
    constraint fk_oi_book  foreign key (book_id)  references books(book_id)
);
go

-- payments
create table payments (
    payment_id     int identity(1,1) primary key,
    order_id       int not null unique,
    wallet_id      int not null,
    amount_paid    decimal(10,2) not null,
    payment_status varchar(20) not null default 'Success'
                   check (payment_status in ('Success', 'Failed', 'Refunded')),
    paid_at        datetime default getdate(),
    constraint fk_pay_order  foreign key (order_id)  references orders(order_id),
    constraint fk_pay_wallet foreign key (wallet_id) references wallets(wallet_id)
);
go

-- reviews and ratings
create table reviews (
    review_id   int identity(1,1) primary key,
    user_id     int not null,
    book_id     int not null,
    rating      tinyint not null check (rating between 1 and 5),
    review_text varchar(max),
    created_at  datetime default getdate(),
    constraint uq_review   unique (user_id, book_id),
    constraint fk_rev_user foreign key (user_id) references users(user_id),
    constraint fk_rev_book foreign key (book_id) references books(book_id)
);
go

-- wishlist 
create table wishlist (
    wishlist_id int identity(1,1) primary key,
    user_id     int not null,
    book_id     int not null,
    added_at    datetime default getdate(),
    constraint uq_wishlist unique (user_id, book_id),
    constraint fk_wl_user  foreign key (user_id) references users(user_id),
    constraint fk_wl_book  foreign key (book_id) references books(book_id)
);
go

-- stock management log 
create table stock_log (
    log_id     int identity(1,1) primary key,
    book_id    int not null,
    change_qty int not null,
    reason     varchar(255),
    changed_by int,
    changed_at datetime default getdate(),
    constraint fk_sl_book foreign key (book_id)    references books(book_id),
    constraint fk_sl_user foreign key (changed_by) references users(user_id)
);
go

-- ============================================================
-- sample data
-- ============================================================

insert into roles (role_name) values ('admin');
insert into roles (role_name) values ('user');
go

insert into genres (genre_name) values ('Fiction');
insert into genres (genre_name) values ('Non-Fiction');
insert into genres (genre_name) values ('Science');
insert into genres (genre_name) values ('History');
insert into genres (genre_name) values ('Fantasy');
insert into genres (genre_name) values ('Mystery');
insert into genres (genre_name) values ('Biography');
insert into genres (genre_name) values ('Thriller');
insert into genres (genre_name) values ('Romance');
insert into genres (genre_name) values ('Poetry');
insert into genres (genre_name) values ('Self-Help');
go

insert into authors (author_name, bio) values ('J.K. Rowling',       'British author of the Harry Potter series and related wizarding-world fiction.');
insert into authors (author_name, bio) values ('George Orwell',      'English novelist and essayist; landmark works include 1984 and Animal Farm.');
insert into authors (author_name, bio) values ('Stephen Hawking',    'Theoretical physicist who brought cosmology and black holes to a wide audience.');
insert into authors (author_name, bio) values ('Agatha Christie',    'Best-selling novelist; creator of Hercule Poirot and Miss Marple.');
insert into authors (author_name, bio) values ('Tolkien',            'Philologist and author of The Hobbit and The Lord of the Rings.');
insert into authors (author_name, bio) values ('Jane Austen',      'English novelist of manners; sharp social observation and enduring love stories.');
insert into authors (author_name, bio) values ('Neil Gaiman',      'Fantasy and mythic fiction across novels, comics, and television.');
insert into authors (author_name, bio) values ('Kazuo Ishiguro',   'Nobel laureate; subtle novels of memory, identity, and moral choice.');
insert into authors (author_name, bio) values ('Patrick Rothfuss', 'Fantasy author best known for The Kingkiller Chronicle.');
insert into authors (author_name, bio) values ('Andy Weir',        'Engineer-turned-author; hard-science storytelling with humor and heart.');
insert into authors (author_name, bio) values ('Paula Hawkins',    'Psychological thriller writer; explores unreliable memory and obsession.');
insert into authors (author_name, bio) values ('Yuval Noah Harari', 'Historian and public intellectual; sweeping narratives of humankind.');
insert into authors (author_name, bio) values ('Michelle Obama',   'Lawyer, advocate, and memoirist; former First Lady of the United States.');
insert into authors (author_name, bio) values ('Brandon Sanderson', 'Prolific fantasy author; intricate magic systems and epic series.');
insert into authors (author_name, bio) values ('Fredrik Backman',  'Swedish novelist of warm, bittersweet stories about ordinary people.');
insert into authors (author_name, bio) values ('Haruki Murakami',  'Japanese novelist blending realism, surrealism, and pop culture.');
insert into authors (author_name, bio) values ('Ernest Hemingway', 'American novelist and journalist; spare prose and the lost generation era.');
insert into authors (author_name, bio) values ('Alex Michaelides', 'Screenwriter and novelist; twist-driven psychological suspense.');
insert into authors (author_name, bio) values ('James Clear',      'Writer on habits, decision-making, and continuous improvement.');
go

-- Passwords (bcrypt): admin = Admin123! | demo users = User123!
insert into users (role_id, name, email, password, phone, address) values (1, 'Admin', 'admin@bookstore.com', '$2a$10$FukipIqmK4UlQTxrjUDP8.TDpmrmP5tCR4TnJca9j6e7lJ4pu6Zve', '0300-0000001', 'Admin HQ');
insert into users (role_id, name, email, password, phone, address) values (2, 'Alice', 'alice@example.com',   '$2a$10$YZzGyaeW6JAq1/H6g90XAOQKMhUvrRPX6hh9/a2Mpueq1WaawIjg.', '0300-1111111', '12 Rose St, Lahore');
insert into users (role_id, name, email, password, phone, address) values (2, 'Bob',  'bob@example.com',     '$2a$10$YZzGyaeW6JAq1/H6g90XAOQKMhUvrRPX6hh9/a2Mpueq1WaawIjg.', '0300-2222222', '45 Oak Ave, Karachi');
insert into users (role_id, name, email, password, phone, address) values (2, 'Sara Ahmed', 'sara@example.com',    '$2a$10$YZzGyaeW6JAq1/H6g90XAOQKMhUvrRPX6hh9/a2Mpueq1WaawIjg.', '0300-3333333', '7 Pine Rd, Islamabad');
go

insert into books (title, author_id, genre_id, price, stock, description, cover_url) values
('Harry Potter and the Sorcerer Stone', 1, 5, 1200.00, 50,
 'Eleven-year-old Harry learns he is a wizard and enters Hogwarts, where friendship, danger, and destiny collide. A cornerstone of modern fantasy for readers of all ages.',
 '/covers/harry-potter-sorcerers-stone.jpg'),
('1984', 2, 1, 850.00, 30,
 'Winston Smith lives under total surveillance in Oceania, where the Party rewrites truth and crushes dissent. A chilling portrait of propaganda, fear, and the erosion of freedom.',
 '/covers/1984.jpg'),
('Animal Farm', 2, 1, 700.00, 25,
 'Farm animals overthrow their human master only to watch a new tyranny emerge. A sharp allegory about power, equality, and corruption.',
 '/covers/animal-farm.jpg'),
('A Brief History of Time', 3, 3, 950.00, 20,
 'From the Big Bang to black holes, Hawking explains space, time, and the universe with clarity and wonder—ideal for curious non-specialists.',
 '/covers/brief-history-of-time.jpg'),
('Murder on the Orient Express', 4, 6, 800.00, 15,
 'Detective Hercule Poirot must solve a murder aboard a snowbound luxury train where every passenger has secrets. A tightly plotted classic.',
 '/covers/murder-orient-express.jpg'),
('The Lord of the Rings', 5, 5, 1500.00, 40,
 'Frodo Baggins undertakes a perilous quest to destroy the One Ring. Epic battles, deep lore, and an unforgettable journey through Middle-earth.',
 '/covers/lord-of-the-rings.jpg'),
('Pride and Prejudice', 6, 9, 890.00, 28,
 'Elizabeth Bennet and the proud Mr. Darcy navigate misunderstandings, family pressure, and social class in Regency England. Witty, romantic, and endlessly quotable.',
 '/covers/pride-and-prejudice.jpg'),
('American Gods', 7, 5, 1100.00, 22,
 'Shadow Moon is drawn into a road trip across America where old gods war with new ones for belief and relevance. Mythic, strange, and fiercely imaginative.',
 '/covers/american-gods.jpg'),
('Never Let Me Go', 8, 1, 920.00, 18,
 'Kathy, Ruth, and Tommy grow up at a secluded English school with a hidden purpose. A restrained, heartbreaking meditation on memory, love, and mortality.',
 '/covers/never-let-me-go.jpg'),
('The Name of the Wind', 9, 5, 1350.00, 24,
 'Kvothe recounts his rise from gifted orphan to legendary arcanist and musician. Rich world-building, music, and mystery fuel this modern fantasy favorite.',
 '/covers/name-of-the-wind.jpg'),
('Project Hail Mary', 10, 3, 1050.00, 26,
 'An astronaut wakes alone with no memory—only a mission to save Earth. Clever science, humor, and friendship drive this high-stakes space adventure.',
 '/covers/project-hail-mary.jpg'),
('The Girl on the Train', 11, 6, 780.00, 20,
 'Rachel watches a couple from her commuter train until she becomes entangled in a disappearance. A propulsive psychological thriller about perception and guilt.',
 '/covers/girl-on-the-train.jpg'),
('Sapiens', 12, 2, 880.00, 32,
 'A sweeping look at how Homo sapiens spread, cooperated through stories, and reshaped the planet—from foragers to farmers to the information age.',
 '/covers/sapiens.jpg'),
('Becoming', 13, 7, 990.00, 19,
 'Michelle Obama reflects on childhood, public service, motherhood, and life in the White House with honesty, warmth, and hard-won perspective.',
 '/covers/becoming.jpg'),
('The Way of Kings', 14, 5, 1400.00, 16,
 'On the storm-swept world of Roshar, soldiers and scholars navigate ancient oaths and shattered kingdoms. The opening volume of an epic Stormlight Archive saga.',
 '/covers/way-of-kings.jpg'),
('A Man Called Ove', 15, 1, 720.00, 21,
 'A grumpy widower whose strict routines mask deep grief finds his neighborhood—and his heart—disrupted by new neighbors. Tender, funny, and humane.',
 '/covers/a-man-called-ove.jpg'),
('Norwegian Wood', 16, 1, 860.00, 17,
 'A Tokyo student navigates love, loss, and mental health amid 1960s student unrest. Intimate, melancholy, and unmistakably Murakami.',
 '/covers/norwegian-wood.jpg'),
('The Sun Also Rises', 17, 1, 690.00, 23,
 'American expatriates drift through 1920s Paris and Spain, chasing bullfights, romance, and meaning after the Great War. Lean prose and restless energy.',
 '/covers/the-sun-also-rises.jpg'),
('The Silent Patient', 18, 8, 830.00, 25,
 'A psychotherapist becomes obsessed with a famous painter who stopped speaking after allegedly murdering her husband. A twisty, addictive thriller.',
 '/covers/the-silent-patient.jpg'),
('Atomic Habits', 19, 11, 750.00, 35,
 'Tiny changes, clear systems, and identity-based habits compound into remarkable results. Practical frameworks for building good habits and breaking bad ones.',
 '/covers/atomic-habits.jpg');
go

insert into wallets (user_id, balance) values (2, 5000.00);
insert into wallets (user_id, balance) values (3, 3000.00);
insert into wallets (user_id, balance) values (4, 7000.00);
go

insert into discounts (code, discount_pct, max_uses, valid_from, valid_until) values ('SAVE10', 10.00, 100, '2026-01-01', '2026-12-31');
insert into discounts (code, discount_pct, max_uses, valid_from, valid_until) values ('BOOK20', 20.00, 50,  '2026-01-01', '2026-06-30');
go

insert into cart (user_id, book_id, quantity) values (2, 1, 1);
insert into cart (user_id, book_id, quantity) values (2, 4, 2);
insert into cart (user_id, book_id, quantity) values (3, 2, 1);
insert into cart (user_id, book_id, quantity) values (4, 6, 1);
go

insert into orders (user_id, discount_id, total_amount, status) values (2, 1,    2160.00, 'Completed');
insert into orders (user_id, discount_id, total_amount, status) values (3, null, 850.00,  'Completed');
insert into orders (user_id, discount_id, total_amount, status) values (4, 2,    1200.00, 'Pending');
go

insert into order_items (order_id, book_id, quantity, unit_price) values (1, 1, 1, 1200.00);
insert into order_items (order_id, book_id, quantity, unit_price) values (1, 4, 2, 950.00);
insert into order_items (order_id, book_id, quantity, unit_price) values (2, 2, 1, 850.00);
insert into order_items (order_id, book_id, quantity, unit_price) values (3, 6, 1, 1500.00);
go

insert into payments (order_id, wallet_id, amount_paid) values (1, 1, 2160.00);
insert into payments (order_id, wallet_id, amount_paid) values (2, 2, 850.00);
go

insert into reviews (user_id, book_id, rating, review_text) values
(2, 1, 5, 'Absolutely magical! A must read.'),
(2, 4, 4, 'Mind-bending science made simple.'),
(3, 2, 5, 'Chilling and thought-provoking.'),
(4, 6, 5, 'Epic adventure, stunning world-building.'),
(1, 4, 5, 'Still one of the clearest introductions to cosmology we stock.'),
(1, 5, 4, 'Poirot at his best; the solution is unforgettable.'),
(3, 1, 4, 'Great entry to the series; pacing is a bit slow at the start.'),
(4, 2, 5, 'Every reread reveals another layer of dread.'),
(2, 2, 4, 'Bleak but essential; the appendix on Newspeak is genius.'),
(2, 3, 5, 'Short, sharp, and painfully relevant.'),
(2, 5, 5, 'Clues are fair; the train setting is pure atmosphere.'),
(2, 6, 5, 'The gold standard for epic fantasy.'),
(3, 3, 4, 'Clever allegory; the final scene still stings.'),
(3, 5, 5, 'Christie plotting is surgical.'),
(3, 6, 4, 'Dense prose but worth every page.'),
(4, 1, 5, 'My kids and I loved it together.'),
(4, 3, 4, 'Dark humor under the tragedy.'),
(4, 5, 5, 'Could not put it down on a long flight.'),
(1, 6, 5, 'We reorder this constantly - customer favorite.'),
(2, 7, 5, 'Elizabeth Bennet is iconic for a reason.'),
(3, 7, 5, 'Witty dialogue; perfect comfort read.'),
(4, 7, 4, 'Romance with real social bite.'),
(2, 8, 5, 'Gaiman voice is addictive; road-trip America as myth.'),
(3, 8, 4, 'Weird in the best way; stick with it.'),
(1, 8, 5, 'Staff pick - ambitious and unforgettable.'),
(1, 9, 5, 'Quiet devastation; stayed with me for weeks.'),
(2, 9, 4, 'Beautifully written; emotionally heavy.'),
(4, 9, 5, 'Ishiguro restraint is masterful.'),
(3, 10, 5, 'Kvothe voice hooks you immediately.'),
(4, 10, 5, 'Magic school done with lyrical prose.'),
(1, 10, 4, 'Waiting patiently for book three!'),
(2, 11, 5, 'Funny, smart, and genuinely tense.'),
(3, 11, 5, 'Hard SF that still has heart.'),
(4, 11, 4, 'Some science dense but worth it.'),
(1, 12, 4, 'Unreliable narrators done right.'),
(2, 12, 5, 'Twisty and cinematic.'),
(3, 12, 4, 'Dark and propulsive - read in one sitting.'),
(4, 12, 5, 'Hawkins nails creeping dread.'),
(1, 13, 5, 'Big ideas explained with clarity.'),
(2, 13, 4, 'Provocative even when you disagree.'),
(3, 13, 5, 'Changed how I think about cooperation.'),
(4, 13, 4, 'Sweeping and readable history.'),
(1, 14, 5, 'Honest, inspiring, and deeply human.'),
(2, 14, 5, 'Audio version is wonderful too.'),
(3, 14, 4, 'Powerful reflections on public life.'),
(4, 14, 5, 'Gifted this to three friends.'),
(2, 15, 5, 'Stormlight at its finest - epic scale.'),
(3, 15, 5, 'Magic system nerds will adore this.'),
(4, 15, 4, 'Long but rewarding; give it 200 pages.'),
(1, 15, 5, 'Sanderson delivers spectacle and soul.'),
(2, 16, 5, 'Laugh-out-loud moments with real tears.'),
(3, 16, 5, 'Backman writes empathy like no one else.'),
(4, 16, 4, 'Small story, huge emotional payoff.'),
(1, 16, 5, 'Perfect book club pick.'),
(1, 17, 4, 'Dreamlike and melancholic.'),
(2, 17, 5, 'Murakami mood in peak form.'),
(3, 17, 4, 'Not for everyone, but I loved the vibe.'),
(4, 17, 5, 'Soundtrack-worthy atmosphere.'),
(2, 18, 4, 'Sparse Hemingway style still hits.'),
(3, 18, 5, 'Bullfighting scenes are electric.'),
(4, 18, 4, 'Expats adrift - felt surprisingly modern.'),
(2, 19, 5, 'Did not see that ending coming.'),
(3, 19, 5, 'Gripped me from the therapy sessions onward.'),
(1, 19, 4, 'Clever structure; a few leaps but fun.'),
(4, 19, 5, 'Best thriller I read this year.'),
(2, 20, 5, 'Small habits, huge results—actionable.'),
(3, 20, 5, 'Clear frameworks I still use daily.'),
(4, 20, 4, 'Motivational without fluff.'),
(1, 20, 5, 'We recommend this to students constantly.');
go

insert into wishlist (user_id, book_id) values (2, 6);
insert into wishlist (user_id, book_id) values (3, 5);
insert into wishlist (user_id, book_id) values (4, 1);
insert into wishlist (user_id, book_id) values (4, 3);
go

insert into stock_log (book_id, change_qty, reason, changed_by) values (1,  50, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (2,  30, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (3,  25, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (4,  20, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (5,  15, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (6,  40, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (7,  28, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (8,  22, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (9,  18, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (10, 24, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (11, 26, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (12, 20, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (13, 32, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (14, 19, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (15, 16, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (16, 21, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (17, 17, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (18, 23, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (19, 25, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (20, 35, 'Initial stock',    1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (1,  -1, 'Sold via order 1', 1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (4,  -2, 'Sold via order 1', 1);
insert into stock_log (book_id, change_qty, reason, changed_by) values (2,  -1, 'Sold via order 2', 1);
go

-- 1. top 5 books by average rating
select top 5
    b.book_id,
    b.title,
    a.author_name,
    round(avg(cast(r.rating as decimal(5,2))), 2) as avg_rating,
    count(r.review_id) as total_reviews
from books b
join authors a on b.author_id = a.author_id
join reviews r on b.book_id   = r.book_id
group by b.book_id, b.title, a.author_name
order by avg_rating desc, total_reviews desc;
go

-- 2. user feedback / reviews for a specific book (book_id = 1)
select
    u.name,
    r.rating,
    r.review_text,
    r.created_at
from reviews r
join users u on r.user_id = u.user_id
where r.book_id = 1
order by r.created_at desc;
go

-- 3. search books by genre
select
    b.title,
    a.author_name,
    g.genre_name,
    b.price,
    b.stock
from books b
join authors a on b.author_id = a.author_id
join genres  g on b.genre_id  = g.genre_id
where g.genre_name = 'Fantasy';
go

-- 4. search books by author
select
    b.title,
    b.price,
    b.stock,
    b.description
from books b
join authors a on b.author_id = a.author_id
where a.author_name like '%Rowling%';
go

-- 5. search books by price range
select
    b.title,
    a.author_name,
    b.price
from books b
join authors a on b.author_id = a.author_id
where b.price between 700 and 1200
order by b.price asc;
go

-- 6. view user shopping cart (user_id = 2)
select
    u.name,
    b.title,
    c.quantity,
    (b.price * c.quantity) as subtotal
from cart c
join users u on c.user_id = u.user_id
join books b on c.book_id = b.book_id
where c.user_id = 2;
go

-- 7. view all orders with status (admin)
select
    o.order_id,
    u.name        as customer,
    o.total_amount,
    o.status,
    d.code        as discount_code,
    o.ordered_at
from orders o
join users u          on o.user_id     = u.user_id
left join discounts d on o.discount_id = d.discount_id
order by o.ordered_at desc;
go

-- 8. order details with items (order_id = 1)
select
    o.order_id,
    b.title,
    oi.quantity,
    oi.unit_price,
    (oi.quantity * oi.unit_price) as line_total
from order_items oi
join orders o on oi.order_id = o.order_id
join books  b on oi.book_id  = b.book_id
where o.order_id = 1;
go

-- 9. user wallet balance (user_id = 2)
select
    u.name,
    w.balance
from wallets w
join users u on w.user_id = u.user_id
where w.user_id = 2;
go

-- 10. stock management report (admin)
select
    b.title,
    b.stock as current_stock,
    sum(case when sl.change_qty > 0 then sl.change_qty else 0 end)      as total_restocked,
    sum(case when sl.change_qty < 0 then abs(sl.change_qty) else 0 end) as total_sold
from books b
left join stock_log sl on b.book_id = sl.book_id
group by b.book_id, b.title, b.stock
order by b.title;
go

-- 11. user wishlist (user_id = 2)
select
    u.name,
    b.title,
    a.author_name,
    b.price,
    wl.added_at
from wishlist wl
join users   u on wl.user_id  = u.user_id
join books   b on wl.book_id  = b.book_id
join authors a on b.author_id = a.author_id
where wl.user_id = 2;
go

-- 12. payment history
select
    p.payment_id,
    o.order_id,
    u.name as customer,
    p.amount_paid,
    p.payment_status,
    p.paid_at
from payments p
join orders o on p.order_id = o.order_id
join users  u on o.user_id  = u.user_id
order by p.paid_at desc;
go

-- 13. discount usage report
select
    code,
    discount_pct,
    used_count,
    max_uses,
    valid_from,
    valid_until,
    is_active
from discounts
order by used_count desc;
go

-- 14. best selling books (by total quantity sold)
select
    b.title,
    sum(oi.quantity) as total_sold
from order_items oi
join books  b on oi.book_id  = b.book_id
join orders o on oi.order_id = o.order_id
where o.status = 'Completed'
group by b.book_id, b.title
order by total_sold desc;
go

-- 15. low stock alert (stock < 20)
select
    b.title,
    a.author_name,
    b.stock
from books b
join authors a on b.author_id = a.author_id
where b.stock < 20
order by b.stock asc;
go

-- ============================================================
-- views
-- ============================================================

-- view 1: top 5 books by rating (include price/stock/cover for API + UI)
create view vw_top5_books as
select top 5
    b.book_id,
    b.title,
    a.author_name,
    g.genre_name,
    b.price,
    b.stock,
    b.cover_url,
    round(avg(cast(r.rating as decimal(5,2))), 2) as avg_rating,
    count(r.review_id) as review_count
from books b
join authors a      on b.author_id = a.author_id
join genres  g      on b.genre_id  = g.genre_id
left join reviews r on b.book_id   = r.book_id
group by b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url
order by avg_rating desc;
go

-- view 2: user feedback summary
create view vw_user_feedback as
select
    b.title       as book_title,
    u.name        as reviewer,
    r.rating,
    r.review_text,
    r.created_at
from reviews r
join users u on r.user_id = u.user_id
join books b on r.book_id = b.book_id;
go

-- view 3: full inventory / stock overview (admin)
create view vw_inventory as
select
    b.book_id,
    b.title,
    a.author_name,
    g.genre_name,
    b.price,
    b.stock,
    case
        when b.stock = 0  then 'Out of Stock'
        when b.stock < 10 then 'Low Stock'
        else 'In Stock'
    end as stock_status
from books b
join authors a on b.author_id = a.author_id
join genres  g on b.genre_id  = g.genre_id;
go

-- view 4: order summary for admin
create view vw_order_summary as
select
    o.order_id,
    u.name        as customer,
    u.email,
    o.total_amount,
    o.status,
    d.code        as discount_used,
    o.ordered_at
from orders o
join users u          on o.user_id     = u.user_id
left join discounts d on o.discount_id = d.discount_id;
go

-- view 5: wallet balances
create view vw_wallet_balances as
select
    u.user_id,
    u.name,
    u.email,
    w.balance
from wallets w
join users u on w.user_id = u.user_id;
go