import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class SafeRepo {
    public ResultSet findByOrderId(Connection conn, String orderId) throws SQLException {
        PreparedStatement ps = conn.prepareStatement("SELECT * FROM orders WHERE order_id = ?");
        ps.setString(1, orderId);
        return ps.executeQuery();
    }
}
