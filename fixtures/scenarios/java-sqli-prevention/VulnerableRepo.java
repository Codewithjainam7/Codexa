import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class VulnerableRepo {
    public ResultSet findByOrderId(Statement stmt, String orderId) throws SQLException {
        return stmt.executeQuery("SELECT * FROM orders WHERE order_id = '" + orderId + "'");
    }
}
