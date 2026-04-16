const express = require("express");
const mysql = require("mysql2");
const { version } = require("react");
const app = express();
const port = 3000;

const connection = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "projetoteste",
});

connection.connect((err) => {
  if (err) {
    console.error("Erro ao conectar a base de dados:", err.message);
    return;
  }
  console.log("Conexão bem-sucedida a base de dados MySQL!");
});

app.use(express.json());

app.get("/", (req, res) => {
  res.send({
    message: "Bem-vindo à API de teste (projeto 1)!",
    version: "1.0.0",
    endpoints: {
      "PARTE A": {
        "GET /book": "Retorna uma lista de todos os livros disponíveis.",
        "POST /book": "Adiciona um novo livro à coleção.",
        "GET /book/genre/:genre":
          "Retorna uma lista de livros que pertencem a um gênero específico.",
        "PUT /book/discount?id=X&discount=Y":
          "Aplica um desconto a um livro específico, onde X é o ID do livro e Y é a porcentagem de desconto.",
        "GET /book/before/:date":
          "Retorna uma lista de livros publicados antes de uma data específica.",
      },
      "PARTE B": {
        "GET /book/search?id=X":
          "Retorna os detalhes de um livro específico, onde X é o ID do livro.",
        "DELETE /book/:id":
          "Remove um livro específico da coleção, onde :id é o ID do livro a ser removido.",
        "POST /book/filter":
          "Retorna uma lista de livros que correspondem a critérios de filtro fornecidos no corpo da solicitação (por exemplo, gênero, faixa de preço, etc.).",
        "POST /book/:id/comment":
          "Adiciona um comentário a um livro específico, onde :id é o ID do livro.",
        "GET /book/sorted":
          "Retorna uma lista de livros ordenados por data de publicação ou por preço.",
      },
    },
  });
});

// ========================================
// PARTE A - ENDPOINTS (9 valores)
// ========================================

// A.1 - Listar todos os livros (1 valor)
app.get("/book", (req, res) => {
  const query = "SELECT * FROM book";

  connection.query(query, (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livros",
        details: err.message,
      });
    }

    res.status(200).json({
      message: "Lista de livros",
      total: results.length,
      books: results,
    });
  });
});

app.post("/book", (req, res) => {
  const {
    title,
    isbn,
    genre,
    review,
    synopsis,
    pages,
    price,
    published,
    comment,
  } = req.body;
  if (!title || !isbn || !genre || !review || !pages || !price || !published) {
    return res.status(400).json({
      error: "Todos os campos são obrigatórios",
      required: [
        "title",
        "isbn",
        "genre",
        "review",
        "pages",
        "price",
        "published",
      ],
    });
  }
  if (review < 1 || review > 5) {
    return res.status(400).json({
      error: "deve ser um número entre 1 e 5",
    });
  }
  const commentJSON = comment ? JSON.stringify(comment) : "[]";
  const query =
    "INSERT INTO book (title, isbn, genre, review, synopsis, pages, price, published, comment) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
  connection.query(
    query,
    [
      title,
      isbn,
      genre,
      review,
      synopsis || "",
      pages,
      price,
      published,
      commentJSON,
    ],
    (err, results) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(400).json({
            error:
              "Erro ao adicionar livro. Já existe um livro com o mesmo ISBN.",
          });
        }
        console.error("Erro:", err.message);
        return res.status(500).json({
          error: "Erro ao adicionar livro",
          details: err.message,
        });
      }
      res.status(201).json({
        message: "Livro adicionado com sucesso",
        book: {
          id: results.insertId,
          title,
          isbn,
          genre,
          review,
          synopsis,
          pages,
          price,
          published,
          comment,
        },
      });
    },
  );
});

app.get("/book/genre/:genre", (req, res) => {
  const { genre } = req.params;
  const query = "SELECT * FROM book WHERE genre = ?";

  connection.query(query, [genre], (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livros por gênero",
        details: err.message,
      });
    }
    if (results.length === 0) {
      return res.status(404).json({
        error: "Nenhum livro encontrado para o gênero especificado",
        genre: genre,
      });
    }
    res.status(200).json({
      message: "Lista de livros por gênero",
      total: results.length,
      books: results,
    });
  });
});

app.put("/book/discount", (req, res) => {
  const { id, discount } = req.query;
  if (!id || !discount) {
    return res.status(400).json({
      error: "Parâmetros 'id' e 'discount' são obrigatórios",
      required: "id (ID do livro), discount (porcentagem de desconto)",
      example: "/book/discount?id=15&discount=10",
    });
  }
  const discountValue = parseFloat(discount);

  if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
    return res.status(400).json({
      error: "O parâmetro 'discount' deve ser um número entre 0 e 100",
    });
  }
  const selectQuery = "SELECT * FROM book WHERE id = ?";
  connection.query(selectQuery, [id], (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livro",
        details: err.message,
      });
    }
    if (results.length === 0) {
      return res.status(404).json({
        error: "Livro não encontrado",
        id: id,
      });
    }

    const book = results[0];
    const originalPrice = book.price;
    const discountedPrice = originalPrice * (1 - discountValue / 100);

    const updateQuery = "UPDATE book SET price = ? WHERE id = ?";
    connection.query(updateQuery, [newPrice, id], (err, result) => {
      if (err) {
        console.error("Erro:", err.message);
        return res.status(500).json({
          details: err.message,
        });
      }
      res.status(200).json({
        message: "Desconto aplicado com sucesso",
        bookId: id,
        bookTitle: book.title,
        discount: `${discountValue}%`,
        originalPrice: originalPrice,
        newPrice: newPrice,
        saved: originalPrice - newPrice,
      });
    });
  });
});

app.get("/book/before/:date", (req, res) => {
  const { date } = req.params;
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  if (!dateRegex.test(date)) {
    return res.status(400).json({
      error: "O parâmetro 'date' deve estar no formato YYYY-MM-DD",
      example: "/book/before/2020-01-01",
      format: "YYYY-MM-DD",
    });
  }
  const query = "SELECT * FROM book WHERE published < ?";

  connection.query(query, [date], (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livros por data de publicação",
        details: err.message,
      });
    }
    if (results.length === 0) {
      return res.status(404).json({
        error: "Nenhum livro encontrado publicado antes da data especificada",
        date: date,
      });
    }

    res.status(200).json({
      message: "Lista de livros publicados antes da data especificada",
      date: date,
      total: results.length,
      books: results,
    });
  });
});

//PARTE B
app.get("/book/search", (req, res) => {
  const { id } = req.query;
  if (!id) {
    return res.status(400).json({
      error: "O parâmetro 'id' é obrigatório",
      usage: "/book/search?id=1",
    });
  }
  const query = "SELECT * FROM book WHERE id = ?";
  connection.query(query, [id], (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livro por ID",
        details: err.message,
      });
    }
    if (results.length === 0) {
      return res.status(404).json({
        error: "Livro não encontrado",
        id: id,
      });
    }

    res.status(200).json({
      message: "Livro encontrado",
      book: results[0],
    });
  });
});
app.delete("/book/:id", (req, res) => {
  const { id } = req.params;

  // Verificar se existe
  const selectQuery = "SELECT * FROM book WHERE id = ?";

  connection.query(selectQuery, [id], (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livro",
        details: err.message,
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        error: "Livro não encontrado",
        id: id,
        message: "Não é possível apagar um livro que não existe",
      });
    }

    const book = results[0];

    // Apagar
    const deleteQuery = "DELETE FROM book WHERE id = ?";

    connection.query(deleteQuery, [id], (err, result) => {
      if (err) {
        console.error("Erro:", err.message);
        return res.status(500).json({
          error: "Erro ao apagar livro",
          details: err.message,
        });
      }

      res.status(200).json({
        message: "Livro apagado com sucesso",
        deletedBook: {
          id: book.id,
          title: book.title,
          isbn: book.isbn,
        },
        affectedRows: result.affectedRows,
      });
    });
  });
});

app.post("/book/filter", (req, res) => {
  const { keywords } = req.body;
  if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
    return res.status(400).json({
      error:
        "O parâmetro 'keywords' é obrigatório e deve ser um array não vazio",
      format: '{ "keywords": ["keyword1", "keyword2"] }',
      example: '{ "keywords": ["fantasia", "aventura"] }',
    });
  }
  let conditions = keywords.map(() => "synopsis LIKE ?").join(" OR ");
  let query = `SELECT * FROM book WHERE ${conditions}`;
  let values = keywords.map((keyword) => `%${keyword}%`);

  connection.query(query, values, (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao filtrar livros",
        details: err.message,
      });
    }
    if (results.length === 0) {
      return res.status(404).json({
        error: "Nenhum livro encontrado com as palavras-chave especificadas",
        keywords: keywords,
      });
    }
    res.status(200).json({
      message: "Lista de livros filtrados por palavras-chave",
      keywords: keywords,
      total: results.length,
      books: results,
    });
  });
});

app.post("/book/:id/comment", (req, res) => {
  const { id } = req.params;
  const { user, text } = req.body;
 
  // Validação
  if (!user || !text) {
    return res.status(400).json({
      error: "Campos obrigatórios em falta",
      required: ["user", "text"],
      example: '{"user": "João", "text": "Excelente livro!"}',
    });
  }
 
  // Buscar livro atual
  const selectQuery = "SELECT * FROM book WHERE id = ?";
 
  connection.query(selectQuery, [id], (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livro",
        details: err.message,
      });
    }
 
    if (results.length === 0) {
      return res.status(404).json({
        error: "Livro não encontrado",
        id: id,
      });
    }
 
    const book = results[0];
 
    // Parse comentários existentes
    let comments = [];
    try {
      comments = JSON.parse(book.comment || "[]");
      if (!Array.isArray(comments)) {
        comments = [];
      }
    } catch (e) {
      comments = [];
    }
 
    // Criar novo comentário
    const newComment = {
      user: user,
      text: text,
      date: new Date().toISOString().split("T")[0], // YYYY-MM-DD
    };
 
    // Adicionar ao array
    comments.push(newComment);
 
    // Converter para JSON string
    const updatedComments = JSON.stringify(comments);
 
    // Atualizar na BD
    const updateQuery = "UPDATE book SET comment = ? WHERE id = ?";
 
    connection.query(updateQuery, [updatedComments, id], (err, result) => {
      if (err) {
        console.error("Erro:", err.message);
        return res.status(500).json({
          error: "Erro ao adicionar comentário",
          details: err.message,
        });
      }
 
      res.status(200).json({
        message: "Comentário adicionado com sucesso",
        bookId: id,
        bookTitle: book.title,
        newComment: newComment,
        totalComments: comments.length,
        allComments: comments,
        affectedRows: result.affectedRows,
      });
    });
  });
});

app.get("/book/sorted", (req, res) => {
  const query = "SELECT * FROM book";
 
  connection.query(query, (err, results) => {
    if (err) {
      console.error("Erro:", err.message);
      return res.status(500).json({
        error: "Erro ao buscar livros",
        details: err.message,
      });
    }
 
    // Ordenação em JavaScript (crescente)
    const sortedBooks = results.sort((a, b) => a.price - b.price);
 
    res.status(200).json({
      message: "Livros ordenados por preço (crescente)",
      total: sortedBooks.length,
      note: "Ordenação efetuada em JavaScript",
      books: sortedBooks,
    });
  });
});


app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint não encontrado",
    path: req.path,
    method: req.method,
    message: "Consulte GET / para ver os endpoints disponíveis",
  });
});

app.listen(port, () => {
  console.log("========================================");
  console.log("🚀 SERVIDOR EXPRESS A CORRER");
  console.log("========================================");
  console.log(`📍 URL: http://localhost:${port}`);
  console.log(`📅 Data: ${new Date().toLocaleString("pt-PT")}`);
  console.log("========================================");
  console.log("📋 ENDPOINTS DISPONÍVEIS:");
  console.log("");
  console.log("PARTE A:");
  console.log("  GET    /book");
  console.log("  POST   /book");
  console.log("  GET    /book/genre/:genre");
  console.log("  PUT    /book/discount?id=X&discount=Y");
  console.log("  GET    /book/before/:date");
  console.log("");
  console.log("PARTE B:");
  console.log("  GET    /book/search?id=X");
  console.log("  DELETE /book/:id");
  console.log("  POST   /book/filter");
  console.log("  POST   /book/:id/comment");
  console.log("  GET    /book/sorted");
  console.log("========================================");
});
